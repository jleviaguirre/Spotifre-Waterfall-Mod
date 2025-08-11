# Spotfire Waterfall Chart Data Setup

## Overview
This mod transforms Spotfire data view data into a waterfall chart structure with totals and changes.

## Data Structure Requirements

### Required Axes
1. **X Axis (Categorical)**: Categories/labels for your waterfall steps
2. **Y Axis (Continuous)**: Values for each category

### Optional Axes
1. **Color Axis (Categorical)**: Sub-categories for stacked totals

## Expected Data Format in Spotfire

### Example Data Table
| Period | Value | Category |
|--------|-------|----------|
| YearEnd 2024 | 400 | Country A |
| YearEnd 2024 | 650 | Country B |
| Change 1 | -150 | Default |
| Change 2 | 200 | Default |
| Subtotal 1 | 380 | Country A |
| Subtotal 1 | 720 | Country B |
| Change 3 | -150 | Default |
| Subtotal 2 | 380 | Country A |
| Subtotal 2 | 580 | Country B |
| Change 4 | 300 | Default |
| Change 5 | -120 | Default |
| YearEnd 2025 | 350 | Country A |
| YearEnd 2025 | 810 | Country B |

### Axis Configuration in Spotfire
1. **X Axis**: Map to "Period" column
2. **Y Axis**: Map to "Value" column (with Sum aggregation)
3. **Color Axis**: Map to "Category" column (optional, for stacked components)

## Data Transformation Logic

### Automatic Type Detection
The mod automatically determines whether each X-axis category should be a "total" or "change" based on:
- **Totals**: First item, last item, or labels containing:
  - "total"
  - "subtotal" 
  - "yearend"
  - "beginning"
  - "ending"
- **Changes**: All other items

### Output Structure
The mod transforms the Spotfire data into this structure:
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
    // ... more items
]
```

## Customization

### Modifying Type Detection
To customize which items are treated as totals vs changes, edit the logic in `main.ts`:

```typescript
const isTotal = isFirst || isLast || 
               label.toLowerCase().includes("total") || 
               label.toLowerCase().includes("subtotal") || 
               label.toLowerCase().includes("yearend") ||
               // Add your custom keywords here
               label.toLowerCase().includes("beginning") ||
               label.toLowerCase().includes("ending");
```

### Data Processing Notes
- Values are automatically summed when multiple rows have the same X-axis and Color values
- Missing or invalid Y values default to 0
- Color axis is optional - if not provided, all items use "Default" category
- The chart will re-render automatically when Spotfire data changes

## Usage
1. Configure your data table in Spotfire with the required columns
2. Add the waterfall mod to your analysis
3. Map the appropriate columns to X, Y, and Color axes
4. The chart will automatically transform and display your data
