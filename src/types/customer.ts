export interface CustomerInfo {
  name?: string;
  phone: string;
  email?: string;
  address?: string;
}

export interface Testimonial {
  id: string;
  name: string;
  role: string;
  avatar: string;
  rating: number;
  quote: string;
  orderedItem: string;
  visitedDate: string;
}
