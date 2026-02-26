# Specification

## Summary
**Goal:** Fix missing chevron bullet markers in exported PowerPoint files so the export visually matches the slide preview.

**Planned changes:**
- In `exportService.ts`, prefix each bullet list item with the `›` character (Unicode U+203A) when generating the `.pptx` output
- Style the `›` character in the template's accent/primary color (pink/red) to match the preview

**User-visible outcome:** After exporting a presentation, the downloaded `.pptx` file will display the same pink/red chevron arrow markers (`›`) before each bullet point as shown in the slide preview.
