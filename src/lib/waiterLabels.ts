import { ServiceRequestType } from "@/types";

export function formatRequestTypeLabel(type: ServiceRequestType): string {
  switch (type) {
    case "call_waiter":
      return "Call Waiter";
    case "take_order":
      return "Take My Order";
    case "request_bill":
      return "Request Bill";
    case "need_water":
      return "Need Water";
    case "extra_cutlery":
      return "Extra Cutlery";
    case "menu_recommendation":
      return "Menu Recommendation";
    case "napkins":
      return "Napkins";
    case "other_request":
    default:
      return "Assistance Request";
  }
}
