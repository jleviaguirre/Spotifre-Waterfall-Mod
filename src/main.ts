Spotfire.initialize(async (mod: Spotfire.Mod) => {
    /**
     * Create the read function.
     */
    const reader = mod.createReader(mod.visualization.data(), mod.windowSize(), mod.property("myProperty"));

    /**
     * Store the context.
     */
    const context = mod.getRenderContext();

    /**
     * Initiate the read loop
     */
    reader.subscribe(render);

    /**
     * Transform Spotfire data view into waterfall chart structure
     */
    async function transformSpotfireDataToWaterfall(dataView: Spotfire.DataView) {
        const rows = await dataView.allRows();
        const axes = await dataView.axes();
        
        // Check if we have data
        if (!rows || rows.length === 0) {
            return [];
        }
        
        // Check if we have the required axes
        const xAxis = axes.find(axis => axis.name === "X");
        const yAxis = axes.find(axis => axis.name === "Y");
        
        if (!xAxis || !yAxis) {
            throw new Error("Both X and Y axes are required for waterfall chart");
        }

        // Group data by X-axis categories
        const groupedData = new Map<string, Array<{category: string, value: number}>>();
        
        for (const row of rows) {
            const xValue = row.categorical("X").formattedValue();
            const yRawValue = row.continuous("Y").value();
            
            // Ensure Y value is a number
            const yValue = typeof yRawValue === 'number' ? yRawValue : 0;
            
            // Handle color axis for subcategories if available
            let category = "Default";
            try {
                // Check if color axis exists and has data
                const colorAxes = axes.filter(axis => axis.name === "Color");
                if (colorAxes.length > 0) {
                    const colorValue = row.categorical("Color");
                    if (colorValue) {
                        category = colorValue.formattedValue();
                    }
                }
            } catch {
                // Color axis not available or not categorical, use default
            }
            
            if (!groupedData.has(xValue)) {
                groupedData.set(xValue, []);
            }
            
            // Check if this category already exists for this X value
            const existingCategories = groupedData.get(xValue)!;
            const existingCategory = existingCategories.find(c => c.category === category);
            
            if (existingCategory) {
                // Sum values for the same category
                existingCategory.value += yValue;
            } else {
                // Add new category
                existingCategories.push({
                    category: category,
                    value: yValue
                });
            }
        }

        // Transform into waterfall structure
        const waterfallData: Array<{
            label: string;
            type: "total" | "change";
            value?: number;
            components?: Array<{category: string, value: number}>;
        }> = [];

        let isFirst = true;
        const entries = Array.from(groupedData.entries());
        
        for (let i = 0; i < entries.length; i++) {
            const [label, components] = entries[i];
            const isLast = i === entries.length - 1;
            
            // Determine if this should be a "total" or "change" based on business logic
            // You can customize this logic based on your data structure
            const isTotal = isFirst || isLast || 
                           label.toLowerCase().includes("total") || 
                           label.toLowerCase().includes("subtotal") || 
                           label.toLowerCase().includes("yearend") ||
                           label.toLowerCase().includes("beginning") ||
                           label.toLowerCase().includes("ending");
            
            if (isTotal) {
                // Create a total entry with components (matching testData format)
                waterfallData.push({
                    label: label,
                    type: "total",
                    components: components
                });
            } else {
                // Create a change entry with single value
                const totalChange = components.reduce((sum, comp) => sum + comp.value, 0);
                waterfallData.push({
                    label: label,
                    type: "change",
                    value: totalChange
                });
            }
            
            isFirst = false;
        }

        return waterfallData;
    }

    async function render(dataView: Spotfire.DataView, windowSize: Spotfire.Size, prop: Spotfire.ModProperty<string>) {
        /**
         * Check the data view for errors
         */
        let errors = await dataView.getErrors();
        if (errors.length > 0) {
            // Showing an error overlay will hide the mod iframe.
            // Clear the mod content here to avoid flickering effect of
            // an old configuration when next valid data view is received.
            mod.controls.errorOverlay.show(errors);
            return;
        }
        mod.controls.errorOverlay.hide();

        /**
         * Get the hierarchy of the categorical X-axis.
         */
        const xHierarchy = await dataView.hierarchy("X");
        if (!xHierarchy) {
            mod.controls.errorOverlay.show("Cannot find hierarchy in data view for axis 'X'.");
            return;
        }
        const xRoot = await xHierarchy.root();

        if (xRoot == null) {
            // User interaction caused the data view to expire.
            // Don't clear the mod content here to avoid flickering.
            return;
        }

        /**
         * Print out to document
         */
        const container = document.querySelector("#mod-container");
        if (!container) {
            mod.controls.errorOverlay.show(
                "Failed to find the DOM node with id #mod-container which should contain the visualization."
            );
            return;
        }

        /*
        logic here to replace hard coded data source
        */
        
        // Transform Spotfire data into waterfall chart structure
        const waterfallData = await transformSpotfireDataToWaterfall(dataView);
        
        // Pass the transformed data to your waterfall visualization
        // You can now use waterfallData instead of the hard-coded data in waterfall.js
        console.log("Transformed waterfall data:", waterfallData);
        
        // Store the data globally so waterfall.js can access it
        (window as any).waterfallData = waterfallData;
        
        // Clear any existing chart content
        const chartContainer = document.getElementById('chart-container');
        if (chartContainer) {
            chartContainer.innerHTML = '';
        }
        
        // Trigger waterfall chart re-render if the function exists
        if (typeof (window as any).renderWaterfallChart === 'function') {
            (window as any).renderWaterfallChart();
        }

        /**
         * Signal that the mod is ready for export.
         */
        context.signalRenderComplete();
    }
});
