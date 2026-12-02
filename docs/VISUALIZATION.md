# Visualization guide

All three explorers consume the active atlas response. The private workspace obtains it after an owner session check. Public views receive the active publication snapshot. Changing geometry, filters, layouts or lane order is local to the current view. Adding, editing or verifying a relationship in the private graph writes to the workspace API.

## Timeline

The horizontal scale uses UTC and a D3 continuous scale. Publication time is the default. A record with only a verified year is shown against that year's labeled tick, with year precision. The tooltip and detail view show the recorded precision. Preprint and update views omit records missing those specific dates and display the omitted count.

The domain view follows the active taxonomy. The initial pilot offers semantic segmentation, adaptation, generalization, multimodal research, open-vocabulary segmentation, change detection, foundation models and planetary segmentation. Directly classified benchmark papers and unassigned records appear in their own lanes when populated. A paper assigned to multiple branches appears in each matching lane. Annual totals count each paper once. Direction mode shows the chosen parent and its children. Method mode shows method families. The Lanes control hides, restores and reorders rows.

Use the year, method, direction and venue filters together. Search accepts a title, short title, author, keyword, DOI or direction name. Drag the chart or scroll horizontally after zooming to inspect densely populated years. Two tracks keep neighboring labels separate. Marks that still collide form a selectable publication group. Zooming recomputes the groups. Publications on the same date remain selectable from the group list. Latest navigates to the last dated record in the visible lanes. Selecting a paper highlights its recorded neighbors. SVG and PNG downloads preserve the full chart for the current filters and visible lanes, including offscreen time, labels, ticks and node colors. PNG uses up to twice the displayed resolution within browser canvas limits. SVG retains vector text for particularly large charts.

## Landscape

The center represents the current domain or expanded research direction. The figure reads branch names, colors, child counts and paper assignments from the atlas. Each numbered branch counts distinct matching papers in its subtree. The small satellite points represent child directions. Cross-links join branches that actually share classified papers. Their tooltips report the shared count. These links express overlapping classification.

Select a branch to open its inspector, then choose **Expand direction**. Double-clicking expands directly. The inspector lists its associated papers. Use **Up one level** to return. A leaf opens a bounded set of paper nodes and a progressively expanded list. At most eight sibling branches are rendered on a page. D3 controls panning, pointer zoom, pinch zoom and dragging individual branches. **Fit view** restores their original positions. Text controls expose the same drill-down path for keyboard use.

## Knowledge graph

Each paper node is colored by its first assigned top-level direction. Node size increases with its visible relationship degree. The default cluster layout places direction groups apart and adjusts labels for the canvas aspect ratio. Force-directed and breadth-first layouts use Cytoscape's CoSE and hierarchical algorithms. Canvas navigation supports node drag, wheel zoom, pan and fit.

Select an individual node with the pointer or **Focus paper** to inspect it and highlight its neighbors. Selecting an edge or a row in the evidence index opens the recorded assertion, status, confidence when supplied, and its source. Different relation types have distinct colors or strokes. Arrows follow the stored source-to-target direction for citations, extension and inspiration. **Find path** calculates the shortest undirected connection through the filtered set. Examine individual edges to see their recorded direction and meaning.

When more than 120 papers match, the initial graph groups papers by direction. Between-group links aggregate real edges. Open a cluster to inspect pages of up to 120 papers. Search and filters apply to the full authorized dataset before grouping. Shortest paths are computed before pagination and their nodes are included in the visible path.

Owners can create relations, edit evidence, change verification status or delete an edge from its editor. Visitors only see the fields and relations provided in their snapshot. A published citation does not establish a technical dependency.

## Implementation and checks

- `components/viz/AtlasViz.tsx` manages shared filters and lazy-loads the selected renderer.
- `lib/visualization/model.ts` builds ancestry, normalizes time precision, indexes search terms and maps taxonomy to timeline lanes.
- `lib/visualization/network.ts` implements shortest-path traversal over the filtered relation list.
- `tests/viz-model.test.ts` covers ancestry, date precision, filters, path extraction and source links.
- `npx tsx tests/viz-browser.ts final --stress` signs in with the configured owner, captures the integrated application and verifies zoom, selection, evidence access, filters, path tracing and SVG and PNG content. Set `BASE_URL` for a different local port. The optional stress run replaces only the browser's atlas GET response with a deterministic synthetic dataset. It writes no synthetic database rows. Timing includes dispatched user input and browser paint. The independent PostgreSQL performance check measures database access.

The interactive implementation uses [D3 zoom](https://d3js.org/d3-zoom), [D3 scales](https://d3js.org/d3-scale/linear) and [Cytoscape.js](https://js.cytoscape.org/).
