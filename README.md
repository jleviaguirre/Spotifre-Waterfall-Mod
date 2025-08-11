# Waterfall Chart Visualization Mod

A Spotfire visualization mod that creates interactive waterfall charts with stacked bars, showing changes between total values over time or categories.

## Features

- **Stacked Waterfall Bars**: Displays total values as stacked bars with multiple categories
- **Change Indicators**: Shows positive/negative changes between totals with colored bars
- **Connector Lines**: Visual lines connecting bars to show flow
- **Percentage Arrows**: Displays percentage change between total values
- **Interactive Legend**: Category-based color coding for stacked components
- **Responsive Design**: Automatically adjusts to container size

## Data Requirements

The visualization requires three axes to be configured in Spotfire:

1. **X-Axis (Categorical)**: The labels for your waterfall steps (e.g., "YearEnd 2024", "Change 1", "Subtotal", etc.)
2. **Y-Axis (Continuous)**: The values to be displayed (positive or negative changes, total values)
3. **Color Axis (Categorical)**: Categories for stacking within total bars (e.g., "Country A", "Country B")

### ⚠️ Important: Manual Sort Order Required

**You must manually set the sort order of the X-Axis category in Spotfire to achieve the desired waterfall sequence.** 

The waterfall chart depends on a specific logical order (starting total → changes → subtotal → more changes → ending total). Spotfire's default alphabetical or numerical sorting will not produce the correct waterfall flow.

**To set the correct order:**
1. Right-click on your X-Axis categorical column in Spotfire
2. Select "Column Properties" 
3. Go to the "Sort Order" tab
4. Choose "Manual" and arrange your categories in the desired waterfall sequence
5. Apply the changes

**Example correct sequence:**
- YearEnd 2024 (starting total)
- Change 1 (adjustment)
- Change 2 (adjustment) 
- Subtotal 1 (intermediate total)
- Change 3 (adjustment)
- YearEnd 2025 (ending total)

## Getting started

To develop you need to have [Node.js](https://nodejs.org/en) installed.
The recommended IDE for developing Spotfire mods is [Visual Studio Code](https://code.visualstudio.com/).

Before you can start developing run the following commands in this folder:

```sh
npm install # Install dependencies.
npm run build # Builds the mod and generates types from the manifest.
```

Open this folder in Visual Studio Code and run the default build task, either by pressing "Ctrl + Shift + B" or by running the "Start watchers" task.
This will launch three watchers:
- the [TypeScript](https://www.typescriptlang.org/) typechecker, which makes sure you are using the API in a type-safe manner.
- a build watcher, which automatically bundles the TypeScript file found in the `src/main.ts` folder into a JavaScript file which is put in the `build` folder.
- the mods development server, which serves the mod files and mod manifest to Spotfire during development.
Your mod will be rebuilt when any TypeScript file is changed or when the mod manifest changes.

To build outside of Visual Studio Code run:

```sh
npm run build # Builds a minimized version of the mod.
npm run build:dev # Starts a file watcher and builds an unminimized version of the mod, including source maps.
```

## Project Structure

File/Directory Name | Explanation
---|---
index.html|The main entry point of the mod. Contains D3.js library and chart container.
main.css|Styles for the waterfall chart visualization.
src/main.ts|Main TypeScript file containing Spotfire API integration and data transformation logic.
src/waterfall.js|JavaScript file containing the D3-based waterfall chart rendering function.
build/|Contains the bundled result (and possibly source maps) for the TypeScript code.
.vscode/|Contains files which make the development experience in Visual Studio Code seamless.
mod-manifest.json|Defines the mod configuration including the three required axes (X, Y, Color).
package.json|Defines the npm dependencies and development scripts.
tsconfig.json|Contains the TypeScript configuration for this project.

## Data Flow

1. **Spotfire Data View**: Reads data from the configured X, Y, and Color axes
2. **Data Transformation**: `transformSpotfireDataToWaterfall()` converts Spotfire data format to waterfall structure
3. **Chart Rendering**: `renderWaterfallChart()` creates D3-based visualization with stacked bars and connectors
4. **Global Data**: Data is passed via `window.waterfallData` for communication between TypeScript and JavaScript

## Troubleshooting

### Chart Not Displaying
- Ensure all three axes (X, Y, Color) are properly configured in Spotfire
- Check browser console for JavaScript errors
- Verify that data is being passed correctly via `window.waterfallData`

### Incorrect Waterfall Flow
- **Most Common Issue**: X-Axis category is not manually sorted
- Solution: Set manual sort order in Spotfire column properties
- Ensure the sequence follows logical waterfall progression

### D3.js Compatibility Issues
- The mod includes D3.js v7 library in the HTML
- Some Spotfire environments may have D3 conflicts - fallback data is provided for testing

## Data Format Example

The mod expects data in the following structure:
```javascript
[
  {
    "label": "YearEnd 2024",
    "type": "total", 
    "components": [
      { "category": "Country A", "value": 400 },
      { "category": "Country B", "value": 650 }
    ]
  },
  { "label": "Change 1", "type": "change", "value": -150 },
  // ... more data points
]
```

In this template you will find the following files and directories:

File/Directory Name | Explanation
---|---
index.html|The main entry point of the mod. Contains a static script to load the API. The HEAD tag should contain the required `script` and `style` elements.
main.css|Optional static styles.
src/|Contains all TypeScript source files.
build/|Contains the bundled result (and possibly source maps) for the TypeScript code. This is the file that should be refered to from the mod manifest file and index.html.
.vscode/|Contains files which make the development experience in Visual Studio Code seamless. This includes development tasks, debugging configuration, and IntelliSense support for the mods JSON schema.
mod-manifest.json|For more information on the manifest file see the documentation website.
package.json|Defines the npm dependencies of your project as well as a set of scripts used during development.
tsconfig.json|Contains the TypeScript configuration for this project.
