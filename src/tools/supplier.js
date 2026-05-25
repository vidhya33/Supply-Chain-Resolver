import { tool } from "@langchain/core/tools";
import { z } from "zod";

// 1. The standard JavaScript logic (Mocking a supplier directory lookup)
const querySupplierAPI = (partName, shippingMethod) => {
    console.log(`[System] Searching external APIs for ${partName} via ${shippingMethod}...`);

    if (shippingMethod.toLowerCase() === "air") {
        return {
            supplier: "GlobalAir Logistics & Parts",
            costExtra: 15000,
            deliveryDays: 3,
            status: "AVAILABLE_IMMEDIATELY",
            notes: "Guaranteed 3-day delivery via air freight. High transport premium applied."
        };
    }

    // Default response for standard sea freight
    return {
        supplier: "Oceanic Bulk Supplies",
        costExtra: 0,
        deliveryDays: 14,
        status: "AVAILABLE_BUT_DELAYED",
        notes: "Standard pricing, but subject to the same current marine weather delays."
    };
};

// 2. The LangChain Tool Wrapper
export const supplierTool = tool(
    async ({ part_name, shipping_method }) => {
        const result = querySupplierAPI(part_name, shipping_method);
        return JSON.stringify(result);
    },
    {
        name: "search_backup_suppliers",
        description: "Searches for external backup suppliers for a specific part. Use this if the factory inventory is running low.",
        schema: z.object({
            part_name: z.string().describe("The name of the component, e.g., 'lithium batteries'"),
            shipping_method: z.enum(["sea", "air"]).describe("The shipping method. Use 'air' for emergency 3-day delivery or 'sea' for standard 14-day delivery."),
        }),
    }
);