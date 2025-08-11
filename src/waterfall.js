// Waterfall Chart Rendering Function
function renderWaterfallChart() {
        // --- 1. DATA DEFINITION ---
        // Get data from Spotfire mod or use fallback data
        const testData = [
            {
                "label": "YearEnd 2024",
                "type": "total",
                "components": [
                    { "category": "Country A", "value": 400 },
                    { "category": "Country B", "value": 650 }
                ]
            },
            { "label": "Change 1", "type": "change", "value": -150 },
            { "label": "Change 2", "type": "change", "value": 200 },
            {
                "label": "Subtotal 1",
                "type": "total",
                "components": [
                    { "category": "Country A", "value": 380 },
                    { "category": "Country B", "value": 720 }
                ]
            },
            { "label": "Change 3", "type": "change", "value": -150 },
            {
                "label": "Subtotal 2",
                "type": "total",
                "components": [
                    { "category": "Country A", "value": 380 },
                    { "category": "Country B", "value": 580 }
                ]
            },
            { "label": "Change 4", "type": "change", "value": 300 },
            { "label": "Change 5", "type": "change", "value": -120 },
            {
                "label": "YearEnd 2025",
                "type": "total",
                "components": [
                    { "category": "Country A", "value": 350 },
                    { "category": "Country B", "value": 810 }
                ]
            }
        ];

        const data = window.waterfallData || testData; 

        // --- 2. DATA PROCESSING ---
        // This is the core logic to calculate the start and end points for each bar.
        let cumulative = 0;
        const processedData = data.map(d => {
            const item = { ...d }; // Create a copy to avoid mutating original data
            if (item.type === 'total') {
                item.totalValue = d3.sum(item.components, c => c.value);
                item.y0 = 0; // Totals always start from the baseline
                item.y1 = item.totalValue;
                cumulative = item.totalValue; // Reset cumulative value at each total
            } else { // type === 'change'
                item.y0 = cumulative;
                item.y1 = cumulative + item.value;
                cumulative = item.y1;
            }
            return item;
        });

        // Extract all unique category keys for stacking
        const categories = [...new Set(data.flatMap(d => d.components ? d.components.map(c => c.category) : []))];

        // Prepare data for d3.stack()
        const stackData = processedData.map(d => {
            const obj = { label: d.label };
            if (d.type === 'total') {
                categories.forEach(cat => {
                    const component = d.components.find(c => c.category === cat);
                    obj[cat] = component ? component.value : 0;
                });
            } else {
                categories.forEach(cat => {
                    obj[cat] = 0; // Changes have no stacks
                });
            }
            return obj;
        });

        const stack = d3.stack().keys(categories);
        const series = stack(stackData);

        // --- 3. CHART SETUP ---
        const margin = { top: 80, right: 50, bottom: 50, left: 70 };
        const container = document.getElementById('chart-container');
        const width = container.clientWidth - margin.left - margin.right;
        const height = 500 - margin.top - margin.bottom;

        const svg = d3.select("#chart-container").append("svg")
            .attr("width", width + margin.left + margin.right)
            .attr("height", height + margin.top + margin.bottom)
            .attr("viewBox", `0 0 ${width + margin.left + margin.right} ${height + margin.top + margin.bottom}`)
            .append("g")
            .attr("transform", `translate(${margin.left},${margin.top})`);

        // --- 4. SCALES ---
        // X Scale (for bar labels)
        const xScale = d3.scaleBand()
            .domain(processedData.map(d => d.label))
            .range([0, width])
            .padding(0.4);

        // Y Scale (for values)
        const yMax = d3.max(processedData, d => Math.max(d.y0, d.y1, d.totalValue || 0));
        const yScale = d3.scaleLinear()
            .domain([0, yMax * 1.1]) // Add 10% padding to the top
            .range([height, 0]);

        // Color Scale (for stacked bar categories)
        const colorScale = d3.scaleOrdinal()
            .domain(categories)
            .range(["#0c4a6e", "#0ea5e9"]); // Dark Blue, Light Blue

        // --- 5. AXES ---
        const xAxis = d3.axisBottom(xScale);
        svg.append("g")
            .attr("class", "axis x-axis")
            .attr("transform", `translate(0,${height})`)
            .call(xAxis);

        const yAxis = d3.axisLeft(yScale).ticks(10).tickFormat(d3.format("~s"));
        svg.append("g")
            .attr("class", "axis y-axis")
            .call(yAxis);

        // --- 6. RENDER BARS & LABELS ---
        const groups = svg.selectAll(".bar-group")
            .data(processedData)
            .enter()
            .append("g")
            .attr("class", "bar-group")
            .attr("transform", d => `translate(${xScale(d.label)}, 0)`);

        // Render Stacked "Total" Bars
        const stackGroups = svg.selectAll(".stack-group")
            .data(series)
            .enter().append("g")
            .attr("class", "stack-group")
            .attr("fill", d => colorScale(d.key));
        
        stackGroups.selectAll("rect")
            .data(d => d)
            .enter().append("rect")
            .filter(d => d.data.label && processedData.find(p => p.label === d.data.label).type === 'total') // Only draw for total bars
            .attr("x", d => xScale(d.data.label))
            .attr("y", d => yScale(d[1]))
            .attr("height", d => yScale(d[0]) - yScale(d[1]))
            .attr("width", xScale.bandwidth());

        // Render "Change" Bars
        groups.filter(d => d.type === 'change')
            .append("rect")
            .attr("class", "change-bar")
            .attr("y", d => yScale(Math.max(d.y0, d.y1)))
            .attr("height", d => Math.abs(yScale(d.y0) - yScale(d.y1)))
            .attr("width", xScale.bandwidth())
            .attr("fill", d => d.value > 0 ? '#28a745' : '#d9534f');

        // --- 7. RENDER LABELS ---
        // Labels for Stacked Segments
        stackGroups.selectAll(".bar-label")
            .data(d => d)
            .enter().append("text")
            .filter(d => (d[1] - d[0]) > 0) // Only add label if segment has a value
            .attr("class", "bar-label")
            .attr("x", d => xScale(d.data.label) + xScale.bandwidth() / 2)
            .attr("y", d => yScale(d[1]) + (yScale(d[0]) - yScale(d[1])) / 2 + 5) // Center vertically
            .text(d => d3.format(",")(d[1] - d[0]));

        // Labels for Total Bars (Above)
        groups.filter(d => d.type === 'total')
            .append("text")
            .attr("class", "total-label")
            .attr("x", xScale.bandwidth() / 2)
            .attr("y", d => yScale(d.totalValue) - 10)
            .text(d => d3.format(",")(d.totalValue));

        // Labels for Change Bars
        groups.filter(d => d.type === 'change')
            .append("text")
            .attr("class", d => d.value > 0 ? "change-label positive" : "change-label negative")
            .attr("x", xScale.bandwidth() / 2)
            .attr("y", d => d.value > 0 ? yScale(d.y1) - 10 : yScale(d.y1) + 20)
            .text(d => d3.format("+,")(d.value));

        // --- 8. RENDER CONNECTOR LINES ---
        svg.selectAll(".connector-line")
            .data(processedData.slice(0, -1)) // All but the last item
            .enter()
            .append("line")
            .attr("class", "connector-line")
            .attr("x1", (d, i) => {
                const currentLabel = processedData[i].label;
                return xScale(currentLabel) + xScale.bandwidth();
            })
            .attr("y1", (d, i) => {
                const currentItem = processedData[i];
                return yScale(currentItem.y1);
            })
            .attr("x2", (d, i) => {
                const nextLabel = processedData[i + 1].label;
                return xScale(nextLabel);
            })
            .attr("y2", (d, i) => {
                const currentItem = processedData[i];
                return yScale(currentItem.y1);
            });

        // --- 9. RENDER DIFFERENCE ARROWS ---
        const totalBars = processedData.filter(d => d.type === 'total');
        for (let i = 0; i < totalBars.length - 1; i++) {
            const startBar = totalBars[i];
            const endBar = totalBars[i+1];
            
            // Find the change bars between these two totals
            const startIndex = processedData.findIndex(p => p.label === startBar.label);
            const endIndex = processedData.findIndex(p => p.label === endBar.label);

            const arrowY = yScale(yMax * 1.1) + 10; // Position arrow above the chart

            // Arrow Line
            const arrowLine = svg.append("line")
                .attr("class", "diff-arrow-line")
                .attr("x1", xScale(startBar.label) + xScale.bandwidth() / 2)
                .attr("y1", arrowY)
                .attr("y2", arrowY)
                .attr("x2", xScale(endBar.label) + xScale.bandwidth() / 2)
                .attr("marker-end", "url(#arrowhead)");

            // Arrow Head Definition
            svg.append("defs").append("marker")
                .attr("id", "arrowhead")
                .attr("viewBox", "-0 -5 10 10")
                .attr("refX", 5)
                .attr("refY", 0)
                .attr("orient", "auto")
                .attr("markerWidth", 6)
                .attr("markerHeight", 6)
                .attr("xoverflow", "visible")
                .append("svg:path")
                .attr("d", "M 0,-5 L 10 ,0 L 0,5")
                .attr("fill", "#6b7280");

            // Arrow Text (Percentage Difference)
            const percentageChange = ((endBar.totalValue - startBar.totalValue) / startBar.totalValue) * 100;
            svg.append("text")
                .attr("class", "diff-arrow-text")
                .attr("x", (xScale(startBar.label) + xScale(endBar.label) + xScale.bandwidth()) / 2)
                .attr("y", arrowY - 10)
                .text(`${d3.format("+.1f")(percentageChange)}%`);
        }

        // --- 10. RENDER LEGEND ---
        const legend = svg.append("g")
            .attr("class", "legend")
            .attr("transform", `translate(${width / 2 - 100}, -50)`); // Center legend at the top

        const legendItems = legend.selectAll(".legend-item")
            .data(categories)
            .enter()
            .append("g")
            .attr("class", "legend-item")
            .attr("transform", (d, i) => `translate(${i * 120}, 0)`);

        legendItems.append("rect")
            .attr("class", "legend-color-box")
            .attr("width", 15)
            .attr("height", 15)
            .style("fill", colorScale);

        legendItems.append("text")
            .attr("class", "legend-text")
            .attr("x", 20)
            .attr("y", 12)
            .text(d => d);
}

// Make the function globally available
window.renderWaterfallChart = renderWaterfallChart;

// Initialize the chart on page load
document.addEventListener('DOMContentLoaded', function() {
    renderWaterfallChart();
});