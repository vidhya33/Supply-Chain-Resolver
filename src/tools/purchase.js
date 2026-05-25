import { tool } from "@langchain/core/tools";
import { z } from "zod";

// The mock function that "spends" the money
const executePurchaseOrder = (supplier, cost) => {
    console.log(`\n[System] 💸 PROCESSING TRANSACTION: $${cost} to ${supplier}...`);
    return { 
        status: "SUCCESS", 
        orderId: "PO-99992", 
        message: "Purchase order legally bound and executed." 
    };
};

export const purchaseTool = tool(
    async ({ supplier_name, total_cost }) => {
        const result = executePurchaseOrder(supplier_name, total_cost);
        return JSON.stringify(result);
    },
    {
        name: "execute_purchase_order",
        description: "Executes a binding purchase order. ONLY use this after finding a valid backup supplier and getting human approval.",
        schema: z.object({
            supplier_name: z.string().describe("The name of the supplier"),
            total_cost: z.number().describe("The total cost of the order in dollars"),
        }),
    }
);