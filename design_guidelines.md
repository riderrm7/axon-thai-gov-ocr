# Thai GovDocs OCR Web App Design Guidelines

## Design Approach: Utility-Focused Design System
Given this is a specialized government document processing tool requiring precision, efficiency, and trust, I'm selecting a **utility-focused approach** using **Material Design** principles. The application prioritizes functionality, accuracy feedback, and professional credibility over visual flair.

## Core Design Principles
- **Trust & Authority**: Professional appearance befitting government document processing
- **Clarity & Precision**: Clear visual hierarchy for accuracy metrics and processing states
- **Efficiency**: Streamlined workflow from upload to markdown output
- **Accessibility**: High contrast, readable typography for technical users

## Color Palette

### Light Mode
- **Primary**: 25 70% 45% (Deep blue - authoritative, trustworthy)
- **Secondary**: 200 15% 25% (Dark gray-blue for text)
- **Success**: 120 60% 35% (Forest green for high accuracy)
- **Warning**: 35 85% 55% (Orange for medium accuracy)
- **Error**: 0 70% 50% (Red for low accuracy/failures)
- **Background**: 0 0% 98% (Off-white)
- **Surface**: 0 0% 100% (Pure white for cards)

### Dark Mode
- **Primary**: 25 70% 65% (Lighter blue)
- **Secondary**: 200 15% 75% (Light gray-blue)
- **Success**: 120 50% 55% (Lighter green)
- **Warning**: 35 80% 65% (Lighter orange)
- **Error**: 0 60% 65% (Lighter red)
- **Background**: 200 10% 8% (Dark blue-gray)
- **Surface**: 200 8% 12% (Slightly lighter surface)

## Typography
- **Primary Font**: Inter (Google Fonts) - excellent readability for technical interfaces
- **Monospace**: JetBrains Mono (Google Fonts) - for accuracy scores and metadata display
- **Heading Scale**: text-3xl, text-2xl, text-xl, text-lg
- **Body Scale**: text-base, text-sm, text-xs

## Layout System
**Spacing Primitives**: 2, 4, 6, 8, 12, 16 (Tailwind units)
- Common spacing: p-4, m-6, gap-4, space-y-8
- Card padding: p-6
- Section margins: my-12, mx-4
- Button padding: px-6 py-3

## Component Library

### Core Components
- **Upload Zone**: Large drag-and-drop area with clear file type indicators
- **Progress Cards**: Showing processing rounds with accuracy meters
- **Accuracy Badges**: Color-coded percentage displays with precise scoring
- **Agent Status Indicators**: Visual feedback for Extractor/Verifier operations
- **Markdown Preview**: Split-view toggle between raw and rendered markdown

### Navigation
- **Header**: Clean top navigation with app title and dark mode toggle
- **Breadcrumbs**: Processing step indicators (Upload → Extract → Verify → Complete)

### Data Displays
- **Accuracy Meters**: Circular progress indicators with percentage labels
- **Processing Logs**: Expandable cards showing round-by-round improvements
- **Metadata Tables**: Clean, scannable display of extraction confidence scores

### Forms & Inputs
- **File Upload**: Prominent drop zone with multiple format support
- **Settings Panel**: Collapsible advanced options for OCR tuning parameters

### Overlays
- **Processing Modal**: Full-screen overlay during document processing
- **Error Dialogs**: Clear error messaging with suggested solutions

## Layout Structure

### Main Interface
1. **Header Bar** (h-16): App branding, processing status, controls
2. **Upload Section** (min-h-64): Prominent file drop zone when no document loaded
3. **Processing Dashboard**: Two-column layout showing:
   - Left: Agent status, rounds, accuracy progression
   - Right: Live markdown preview with toggle
4. **Results Panel**: Final output with copy/download actions

### Processing States
- **Initial**: Large upload zone with clear instructions
- **Processing**: Split view with progress indicators and live preview
- **Complete**: Results view with accuracy summary and export options
- **Error**: Clear error messaging with retry options

## Key Interactions
- **File Upload**: Immediate visual feedback on file acceptance
- **Processing Visualization**: Real-time updates showing agent communications
- **Accuracy Feedback**: Color-coded progression from red (low) to green (90%+)
- **Preview Toggle**: Smooth transition between markdown source and rendered view
- **Export Actions**: One-click copy to clipboard and file download

## Responsive Behavior
- **Desktop**: Full split-screen layout with live preview
- **Tablet**: Stacked layout with expandable preview
- **Mobile**: Single-column flow with bottom sheet preview

## Critical Success Factors
- **Accuracy Prominence**: Large, color-coded accuracy displays are the primary visual focus
- **Process Transparency**: Clear visualization of the multi-agent workflow
- **Professional Credibility**: Clean, government-appropriate visual treatment
- **Error Recovery**: Helpful guidance when processing fails or accuracy is low

This design emphasizes the technical precision required for government document processing while maintaining usability for non-technical users who need to process official Thai documents reliably.