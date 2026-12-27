<?php

namespace App\Services\Contest;

/**
 * Turns untrusted SVG (pasted from an AI's answer) into a clean drawing.
 *
 * Nothing from the input is passed through as-is: the drawing is rebuilt from an allowlist of
 * shapes and their geometry attributes, each value checked, and wrapped in a fixed <svg> root.
 */
class ContestSvg
{
    /** Shapes and the geometry attributes each may keep. */
    public const SHAPES = [
        'path' => ['d'],
        'line' => ['x1', 'y1', 'x2', 'y2'],
        'polyline' => ['points'],
        'polygon' => ['points'],
        'circle' => ['cx', 'cy', 'r'],
        'ellipse' => ['cx', 'cy', 'rx', 'ry'],
        'rect' => ['x', 'y', 'width', 'height', 'rx', 'ry'],
    ];

    /** Largest SVG accepted, in bytes. */
    public const MAX_BYTES = 40_000;

    /** Most shapes in one drawing. */
    public const MAX_SHAPES = 80;

    private const MAX_D = 4_000;

    private const MAX_POINTS = 2_000;

    private const MAX_NUMBER = 1_000;

    public const ACCENT = '#e4572e';

    /** Elements that are skipped without a note: wrappers and harmless metadata. */
    private const QUIET = ['svg', 'g', 'title', 'desc', 'defs', 'metadata'];

    /**
     * @return array{shapes: list<array{tag: string, attrs: array<string, string>}>, removed: list<string>}|string
     *                                                                                                             the clean drawing, or why it was refused
     */
    public static function clean(string $svg): array|string
    {
        if (strlen($svg) > self::MAX_BYTES) {
            return 'The SVG is too large (over '.intdiv(self::MAX_BYTES, 1000).' KB).';
        }
        if (! preg_match('/<svg\b[^>]*>/i', $svg, $open, PREG_OFFSET_CAPTURE)) {
            return 'No <svg> element.';
        }

        $body = substr($svg, $open[0][1] + strlen($open[0][0]));
        $body = (string) preg_replace('/<!--.*?-->/s', '', $body);
        // Drop the content of elements that must never be read as shapes.
        $body = (string) preg_replace('#<(script|style|foreignObject|text)\b.*?</\1\s*>#is', '<$1/>', $body);

        $shapes = [];
        $removed = [];
        $dot = false;
        preg_match_all('/<\s*([a-zA-Z][\w:.-]*)\b([^>]*)>/', $body, $tags, PREG_SET_ORDER);

        foreach ($tags as $tag) {
            $name = strtolower($tag[1]);
            if (! isset(self::SHAPES[$name])) {
                if (! in_array($name, self::QUIET, true)) {
                    $removed[] = "<{$name}>";
                }

                continue;
            }

            $attrs = self::attributes($tag[2]);
            $keep = [];
            foreach (self::SHAPES[$name] as $key) {
                if (! array_key_exists($key, $attrs)) {
                    continue;
                }
                $value = self::value($key, $attrs[$key]);
                if ($value === null) {
                    $removed[] = "{$name} {$key}";

                    continue;
                }
                $keep[$key] = $value;
            }

            foreach (array_keys($attrs) as $key) {
                if (! in_array($key, self::SHAPES[$name], true) && ! in_array($key, ['id', 'fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'xmlns'], true)) {
                    $removed[] = "{$key}=";
                }
            }

            if (! self::complete($name, $keep)) {
                $removed[] = "<{$name}> without its size";

                continue;
            }

            // The signal dot: the first circle marked id="dot". It is always drawn the same way.
            if ($name === 'circle' && ($attrs['id'] ?? null) === 'dot') {
                if ($dot) {
                    $removed[] = 'a second dot';

                    continue;
                }
                $dot = true;
                $keep['r'] = '1.5';
                $shapes[] = ['tag' => 'circle', 'attrs' => ['id' => 'dot'] + $keep];

                continue;
            }

            $shapes[] = ['tag' => $name, 'attrs' => $keep];
            if (count($shapes) > self::MAX_SHAPES) {
                return 'Too many shapes (over '.self::MAX_SHAPES.').';
            }
        }

        $lines = array_filter($shapes, fn (array $s) => ($s['attrs']['id'] ?? null) !== 'dot');
        if ($lines === []) {
            return 'No shapes found.';
        }

        return ['shapes' => $shapes, 'removed' => array_values(array_unique($removed))];
    }

    /**
     * The clean drawing as an SVG file, in the library's format.
     *
     * @param  list<array{tag: string, attrs: array<string, string>}>  $shapes
     */
    public static function toSvg(array $shapes): string
    {
        $out = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">'."\n";
        foreach ($shapes as $shape) {
            $attrs = '';
            foreach ($shape['attrs'] as $key => $value) {
                $attrs .= ' '.$key.'="'.htmlspecialchars($value, ENT_QUOTES | ENT_XML1).'"';
            }
            if (($shape['attrs']['id'] ?? null) === 'dot') {
                $attrs .= ' fill="'.self::ACCENT.'" stroke="none"';
            }
            $out .= "  <{$shape['tag']}{$attrs}/>\n";
        }

        return $out."</svg>\n";
    }

    /** @return array<string, string> */
    private static function attributes(string $source): array
    {
        preg_match_all('/([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*("([^"]*)"|\'([^\']*)\')/', $source, $m, PREG_SET_ORDER);
        $out = [];
        foreach ($m as $a) {
            $out[strtolower($a[1])] = ($a[4] ?? '') !== '' ? $a[4] : $a[3];
        }

        return $out;
    }

    private static function value(string $key, string $value): ?string
    {
        $value = trim($value);

        if ($key === 'd') {
            return strlen($value) <= self::MAX_D && preg_match('/^[MmLlHhVvCcSsQqTtAaZz0-9eE.,+\-\s]+$/', $value) ? self::squash($value) : null;
        }
        if ($key === 'points') {
            return strlen($value) <= self::MAX_POINTS && preg_match('/^[0-9eE.,+\-\s]+$/', $value) ? self::squash($value) : null;
        }

        if (! preg_match('/^[-+]?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?$/', $value) || abs((float) $value) > self::MAX_NUMBER) {
            return null;
        }
        if (in_array($key, ['r', 'rx', 'ry', 'width', 'height'], true) && (float) $value < 0) {
            return null;
        }

        return $value;
    }

    /** @param array<string, string> $attrs */
    private static function complete(string $tag, array $attrs): bool
    {
        return match ($tag) {
            'path' => isset($attrs['d']),
            'line' => isset($attrs['x1'], $attrs['y1'], $attrs['x2'], $attrs['y2']),
            'polyline', 'polygon' => isset($attrs['points']),
            'circle' => isset($attrs['r']),
            'ellipse' => isset($attrs['rx'], $attrs['ry']),
            'rect' => isset($attrs['width'], $attrs['height']),
            default => false,
        };
    }

    private static function squash(string $value): string
    {
        return (string) preg_replace('/\s+/', ' ', $value);
    }
}
