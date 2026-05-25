import { tool } from "@langchain/core/tools";
import { z } from "zod";

// 1. The standard JavaScript logic (Mocking a database)
const checkFactoryInventory = (partName) => {
    console.log(`[System] Checking warehouse for: ${partName}`);
    
    // Hardcoding the "crisis" scenario for our sandbox
    if (partName.toLowerCase().includes("batter")) {
        return { 
            inStock: false, 
            daysOfInventoryLeft: 4, 
            status: "CRITICAL_SHORTAGE" 
        };
    }
    
    // Default response for anything else
    return { 
        inStock: true, 
        daysOfInventoryLeft: 30, 
        status: "HEALTHY" 
    };
};

// 2. The LangChain Tool Wrapper
export const inventoryTool = tool(
    // The function the AI will actually execute
    async ({ part_name }) => {
        const result = checkFactoryInventory(part_name);
        // The tool must return a string back to the AI
        return JSON.stringify(result); 
    },
    {
        // The metadata the AI reads to understand HOW to use this tool
        name: "check_factory_inventory",
        description: "Checks the local factory warehouse for a specific part. Returns how many days of inventory are left.",
        // Zod enforces strict rules on the input the AI must provide
        schema: z.object({
            part_name: z.string().describe("The name of the part to check, e.g., 'lithium batteries'"),
        }),
    }
);