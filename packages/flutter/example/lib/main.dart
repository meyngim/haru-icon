import 'package:flutter/material.dart';
import 'package:haruicon/haruicon.dart';

void main() => runApp(const GalleryApp());

/// A grid of every Haruicon icon with a state switcher.
class GalleryApp extends StatelessWidget {
  const GalleryApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Haruicon',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        useMaterial3: true,
        colorSchemeSeed: haruiconAccent,
      ),
      home: const GalleryPage(),
    );
  }
}

class GalleryPage extends StatefulWidget {
  const GalleryPage({super.key});

  @override
  State<GalleryPage> createState() => _GalleryPageState();
}

class _GalleryPageState extends State<GalleryPage> {
  HaruiconState _state = HaruiconState.idle;

  @override
  Widget build(BuildContext context) {
    final entries = Haruicon.all.entries.toList();
    return Scaffold(
      appBar: AppBar(title: const Text('Haruicon')),
      body: Column(
        children: <Widget>[
          Padding(
            padding: const EdgeInsets.all(16),
            child: SegmentedButton<HaruiconState>(
              showSelectedIcon: false,
              segments: <ButtonSegment<HaruiconState>>[
                for (final s in HaruiconState.values)
                  ButtonSegment<HaruiconState>(value: s, label: Text(s.name)),
              ],
              selected: <HaruiconState>{_state},
              onSelectionChanged: (Set<HaruiconState> selection) {
                setState(() => _state = selection.first);
              },
            ),
          ),
          Expanded(
            child: GridView.builder(
              padding: const EdgeInsets.all(16),
              gridDelegate: const SliverGridDelegateWithMaxCrossAxisExtent(
                maxCrossAxisExtent: 112,
                mainAxisSpacing: 8,
                crossAxisSpacing: 8,
              ),
              itemCount: entries.length,
              itemBuilder: (BuildContext context, int index) {
                final entry = entries[index];
                return Card(
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: <Widget>[
                      HaruiconIcon(
                        entry.value,
                        state: _state,
                        size: 36,
                        successColor: const Color(0xFF2E9E5B),
                        semanticLabel: entry.key,
                      ),
                      const SizedBox(height: 8),
                      Text(
                        entry.key,
                        style: Theme.of(context).textTheme.bodySmall,
                        overflow: TextOverflow.ellipsis,
                      ),
                    ],
                  ),
                );
              },
            ),
          ),
        ],
      ),
    );
  }
}
