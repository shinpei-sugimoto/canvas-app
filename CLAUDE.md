# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a Chrome extension called "Website Canvas" that allows users to draw and annotate on any website. The extension provides a canvas overlay with drawing tools while preserving the ability to interact with the underlying webpage.

## Architecture

### Core Components

- **content.js**: Main functionality implementing the `WebsiteCanvas` class that manages:
  - Canvas overlay creation and management
  - Drawing tools (pen, line, rectangle, circle, eraser)  
  - Mode switching between drawing and interaction modes
  - Data persistence per URL using Chrome storage API
  - Touch/mouse event handling

- **content.css**: Styling for canvas overlays, tool panels, and interaction blocking
  
- **popup.html/js**: Extension popup interface for toggling functionality and clearing drawings

### Key Architecture Patterns

- **Dual Canvas System**: Uses two canvas layers - main canvas for drawings and preview canvas for shape tools and eraser previews
- **Mode-Based Interaction**: Toggles between "drawing mode" (blocks site interaction) and "interaction mode" (allows normal site usage)
- **Per-Site Storage**: Drawings are saved and loaded based on the current URL using Chrome's storage.local API
- **Event Delegation**: Uses message passing between popup and content script for state management

### Drawing System

- **Independent Sizing**: Pen tools (1-20px) and eraser tools (5-80px) have separate size controls
- **Composite Operations**: Uses `globalCompositeOperation` for eraser functionality (`destination-out`)
- **Real-time Previews**: Shape tools show live previews during drawing, eraser shows size indicator
- **Auto-reset**: Drawings are cleared on page reload

## Development

### Testing the Extension

1. Load unpacked extension in Chrome developer mode
2. Navigate to any website
3. Click extension icon and toggle canvas mode
4. Test drawing tools and mode switching

### Key Files to Modify

- **content.js**: Core drawing functionality, tool behavior, event handling
- **content.css**: Visual styling, layout, tool panel appearance  
- **popup.js**: Extension popup logic and Chrome API communication
- **manifest.json**: Extension permissions and configuration

### Common Debugging

- Use Chrome DevTools Console to see content script logs
- Check Chrome extension management page for errors
- Test on different websites to ensure compatibility
- Verify storage persistence across page reloads