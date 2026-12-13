import 'package:flutter/widgets.dart';

import 'icon_data.dart';
import 'motion.g.dart';
import 'motion_types.dart';
import 'painter.dart';
import 'variant.dart';

/// What a Haruicon icon shows right now.
enum HaruiconState {
  /// Rest pose, no motion.
  idle,

  /// Plays the icon's own gesture once.
  active,

  /// Pulses the dot (and spins spinner icons) until the state changes.
  loading,

  /// Pops the dot and settles the body, or redraws the line for draw icons.
  success,

  /// Shakes the body once.
  error,
}

/// What plays the gesture besides [HaruiconState.active].
enum HaruiconTrigger {
  /// Mouse enter and pointer down play the gesture once.
  hover,

  /// Only the `state` reacts.
  none,
}

/// An animated Haruicon icon.
///
/// ```dart
/// HaruiconIcon(Haruicon.bell, state: HaruiconState.loading)
/// ```
///
/// Changing [state] plays that state's motion from the start. To play the
/// gesture from code, give the widget a `GlobalKey<HaruiconIconState>` and
/// call `key.currentState?.play()`.
class HaruiconIcon extends StatefulWidget {
  /// Creates an icon. [icon] is one of the `Haruicon` fields.
  const HaruiconIcon(
    this.icon, {
    super.key,
    this.state = HaruiconState.idle,
    this.size,
    this.color,
    this.accent = haruiconAccent,
    this.successColor,
    this.errorColor,
    this.strokeWidth,
    this.variant = HaruiconVariant.dot,
    this.trigger = HaruiconTrigger.hover,
    this.semanticLabel,
  });

  /// The icon to draw.
  final HaruiconData icon;

  /// What the icon shows right now.
  final HaruiconState state;

  /// Width and height. Defaults to the [IconTheme] size, else 24.
  final double? size;

  /// Line colour. Defaults to the [IconTheme] colour.
  final Color? color;

  /// Signal dot colour.
  final Color accent;

  /// Dot colour in [HaruiconState.success]. Defaults to [accent].
  final Color? successColor;

  /// Dot colour in [HaruiconState.error]. Defaults to [accent].
  final Color? errorColor;

  /// Line width on the 24 grid. Default 1.75, or 2.25 for bold.
  final double? strokeWidth;

  /// Style: dot (default: the outline with the signal dot), outline, bold,
  /// filled, duotone or glass. Only dot draws the dot; in the other styles
  /// loading pulses the whole icon and success and error tint the line.
  /// Line icons with no solid shape draw as lines in filled, duotone and glass.
  final HaruiconVariant variant;

  /// What plays the gesture besides the active state.
  final HaruiconTrigger trigger;

  /// Accessible name. Without it the icon adds nothing to semantics.
  final String? semanticLabel;

  @override
  State<HaruiconIcon> createState() => HaruiconIconState();
}

class _Channel {
  _Channel(this.controller);

  final AnimationController controller;
  HaruiconAnimation? animation;

  HaruiconPose get pose {
    final HaruiconAnimation? a = animation;
    // A finished one-shot is at rest (spin ends at 360 degrees, which is the
    // same picture as 0).
    if (a == null || (!a.loop && controller.isCompleted)) {
      return HaruiconPose.rest;
    }
    return a.sample(controller.value);
  }

  bool get looping => animation?.loop ?? false;

  void play(HaruiconAnimation a) {
    animation = a;
    controller.duration = a.duration;
    if (a.loop) {
      controller.repeat();
    } else {
      controller.forward(from: 0.0);
    }
  }

  void reset() {
    controller.stop();
    controller.value = 0.0;
    animation = null;
  }
}

/// State of a [HaruiconIcon]. Use a `GlobalKey<HaruiconIconState>` to call
/// [play].
class HaruiconIconState extends State<HaruiconIcon>
    with TickerProviderStateMixin {
  late final _Channel _body = _Channel(AnimationController(vsync: this));
  late final _Channel _dot = _Channel(AnimationController(vsync: this));
  late final _Channel _path = _Channel(AnimationController(vsync: this));
  late final Listenable _ticks = Listenable.merge(<Listenable>[
    _body.controller,
    _dot.controller,
    _path.controller,
  ]);

  bool _started = false;
  bool _reduced = false;

  /// Plays the icon's gesture once, as hover does.
  ///
  /// Does nothing with reduced motion, or while a loop (such as the loading
  /// spin) owns the part of the icon the gesture moves.
  void play() {
    if (!mounted || _reduced) {
      return;
    }
    final HaruiconAnimation? gesture = haruiconAnimations[widget.icon.gesture];
    if (gesture == null) {
      return;
    }
    final _Channel channel = _channelFor(gesture.target);
    if (channel.looping) {
      return;
    }
    channel.play(gesture);
  }

  _Channel _channelFor(String target) {
    switch (target) {
      case 'dot':
        return _dot;
      case 'path':
        return _path;
      default:
        return _body;
    }
  }

  void _run(String name) {
    final HaruiconAnimation? a = haruiconAnimations[name];
    if (a != null) {
      _channelFor(a.target).play(a);
    }
  }

  void _applyState() {
    _body.reset();
    _dot.reset();
    _path.reset();
    final HaruiconState state = widget.state;
    if (_reduced) {
      // Reduced motion: only a short dot fade; loading shows a static dot.
      if (state == HaruiconState.active ||
          state == HaruiconState.success ||
          state == HaruiconState.error) {
        _run('fade');
      }
      return;
    }
    switch (state) {
      case HaruiconState.idle:
        break;
      case HaruiconState.active:
        _run(widget.icon.gesture);
      case HaruiconState.loading:
        // Without the dot, the whole icon pulses (spinners spin instead).
        if (haruiconHasDot(widget.variant)) {
          _run('dot-pulse');
        }
        if (widget.icon.loop == 'spin') {
          _run('spin-loop');
        } else if (!haruiconHasDot(widget.variant)) {
          _run('pulse');
        }
      case HaruiconState.success:
        _run('dot-pop');
        _run(widget.icon.gesture == 'draw' ? 'draw' : 'settle');
      case HaruiconState.error:
        _run('shake');
    }
  }

  void _triggered() {
    // Like the web version: a state's own motion wins over hover.
    if (widget.trigger == HaruiconTrigger.hover &&
        (widget.state == HaruiconState.idle ||
            widget.state == HaruiconState.loading)) {
      play();
    }
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final bool reduced = MediaQuery.maybeDisableAnimationsOf(context) ?? false;
    if (!_started || reduced != _reduced) {
      _started = true;
      _reduced = reduced;
      _applyState();
    }
  }

  @override
  void didUpdateWidget(HaruiconIcon oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (widget.state != oldWidget.state ||
        widget.variant != oldWidget.variant ||
        (widget.icon != oldWidget.icon &&
            widget.state == HaruiconState.loading)) {
      _applyState();
    }
  }

  @override
  void dispose() {
    _body.controller.dispose();
    _dot.controller.dispose();
    _path.controller.dispose();
    super.dispose();
  }

  Color _dotTarget() {
    return switch (widget.state) {
      HaruiconState.success => widget.successColor ?? widget.accent,
      HaruiconState.error => widget.errorColor ?? widget.accent,
      _ => widget.accent,
    };
  }

  @override
  Widget build(BuildContext context) {
    final IconThemeData iconTheme = IconTheme.of(context);
    final double size = widget.size ?? iconTheme.size ?? 24.0;
    final double opacity = iconTheme.opacity ?? 1.0;
    final Color baseLine =
        widget.color ?? iconTheme.color ?? const Color(0xFF000000);
    final bool hasDot = haruiconHasDot(widget.variant);
    // Without the dot, success and error tint the line.
    final Color lineTarget = hasDot
        ? baseLine
        : switch (widget.state) {
            HaruiconState.success => widget.successColor ?? baseLine,
            HaruiconState.error => widget.errorColor ?? baseLine,
            _ => baseLine,
          };
    final Color dotTarget = _dotTarget();
    // Without the dot, the drawing includes the part it stood for.
    final Path linePath = hasDot || widget.icon.part == null
        ? widget.icon.path
        : (Path.from(widget.icon.path)
          ..addPath(widget.icon.part!, Offset.zero));
    final HaruiconData icon = widget.icon;
    final bool staticLoading =
        _reduced && widget.state == HaruiconState.loading;

    final Duration fade =
        _reduced ? Duration.zero : const Duration(milliseconds: 160);
    Widget result = TweenAnimationBuilder<Color?>(
      tween: ColorTween(end: lineTarget),
      duration: fade,
      curve: Curves.ease,
      builder: (BuildContext context, Color? lineTween, Widget? child) =>
          TweenAnimationBuilder<Color?>(
        tween: ColorTween(end: dotTarget),
        duration: fade,
        curve: Curves.ease,
        builder: (BuildContext context, Color? dotColor, Widget? child) {
          final Color lineColor = HaruiconPainter.scaleAlpha(
            lineTween ?? lineTarget,
            opacity,
          );
          final Color dot = HaruiconPainter.scaleAlpha(
            dotColor ?? dotTarget,
            opacity,
          );
          return AnimatedBuilder(
            animation: _ticks,
            builder: (BuildContext context, Widget? child) {
              return CustomPaint(
                size: Size.square(size),
                painter: HaruiconPainter(
                  path: linePath,
                  dot: icon.dot,
                  origin: icon.origin,
                  color: lineColor,
                  dotColor: dot,
                  strokeWidth:
                      widget.strokeWidth ?? haruiconStrokeFor(widget.variant),
                  variant: widget.variant,
                  area: icon.area,
                  inner: icon.inner,
                  cross: icon.cross,
                  track: icon.track,
                  tint: HaruiconPainter.scaleAlpha(widget.accent, opacity),
                  body: staticLoading && !hasDot
                      ? const HaruiconPose(o: 0.55)
                      : _body.pose,
                  dotPose:
                      staticLoading ? const HaruiconPose(o: 0.55) : _dot.pose,
                  pathPose: _path.pose,
                ),
              );
            },
          );
        },
      ),
    );

    result = RepaintBoundary(
      child: SizedBox(width: size, height: size, child: result),
    );

    if (widget.trigger == HaruiconTrigger.hover) {
      result = MouseRegion(
        opaque: false,
        onEnter: (_) => _triggered(),
        child: Listener(
          behavior: HitTestBehavior.opaque,
          onPointerDown: (_) => _triggered(),
          child: result,
        ),
      );
    }

    return Semantics(
      label: widget.semanticLabel,
      child: ExcludeSemantics(child: result),
    );
  }
}
