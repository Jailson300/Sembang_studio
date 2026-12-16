
const API_URL =
  "https://script.google.com/macros/s/AKfycbxf94S9NNf4dfpSu3LCe3qw-LVhbpLbElneDs55tvriWzvXjLmxbDz_U-3ntODWyE12/exec";

// Common function for sending requests to Google Apps Script
async function sendRequest<T>(data: object): Promise<T> {

  const response = await fetch(API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "text/plain;charset=utf-8"
    },
    redirect: "follow",
    body: JSON.stringify(data)
  });

  if (!response.ok) {
    throw new Error("Unable to connect to the server.");
  }

  return await response.json() as T;
}

// Customer order information
export interface CustomerOrder {
  name: string;
  phone: string;
  email?: string;
  product: string;
  quantity: number;
  details?: string;
}

// Submit a new order
export function submitCustomerOrder(order: CustomerOrder) {
  return sendRequest<{
    success: boolean;
    message: string;
  }>({
    action: "submitOrder",
    order
  });
}

// Track an existing order
export function trackCustomerOrder(
  orderId: string,
  phone: string
) {
  return sendRequest<{
    success: boolean;
    message?: string;
    order?: {
      orderId: string;
      customerName: string;
      product: string;
      quantity: number;
      orderDate: string;
      orderStatus: string;
      paymentStatus: string;
      expectedDelivery: string;
    };
  }>({
    action: "trackOrder",
    orderId,
    phone
  });
}


export async function testBackendConnection() {

    try {
  
      const result = await fetch(API_URL);
  
      const data = await result.json();
  
      console.log("Backend connection successful:", data);
  
      return data;
  
    } catch (error) {
  
      console.error("Backend connection failed:", error);
  
      throw error;
    }
  }
  
  export function adminLogin(username: string, password: string) {
    return sendRequest<{
      success: boolean;
      message: string;
      token?: string;
    }>({
      action: "adminLogin",
      username,
      password
    });
  }


export function getAdminDashboard(token: string) {
  return sendRequest<{
    success: boolean;
    message?: string;
    summary?: {
      totalOrders: number;
      pendingApprovals: number;
      confirmedOrders: number;
      inProduction: number;
      completedOrders: number;
      totalRevenue: number;
      amountReceived: number;
      outstandingAmount: number;
    };
    recentOrders?: {
      orderId: string;
      customerName: string;
      product: string;
      quantity: number;
      approvalStatus: string;
      orderStatus: string;
      paymentStatus: string;
      totalAmount: number;
      amountPaid: number;
    }[];
  }>({
    action: "getAdminDashboard",
    token
  });
}

export function approveCustomerOrder(token: string, rowNumber: number) {
  return sendRequest<{
    success: boolean;
    message: string;
    orderId?: string;
  }>({
    action: "approveOrder",
    token,
    rowNumber
  });
}

export function updateCustomerOrderStatus(
  token: string,
  rowNumber: number,
  status: string
) {
  return sendRequest<{
    success: boolean;
    message: string;
  }>({
    action: "updateOrderStatus",
    token,
    rowNumber,
    status
  });
}


export function recordCustomerPayment(
  token: string,
  rowNumber: number,
  totalAmount: number,
  paymentAmount: number,
  paymentMethod: string,
  notes: string
) {
  return sendRequest<{
    success: boolean;
    message: string;
    totalAmount?: number;
    amountPaid?: number;
    outstandingAmount?: number;
    paymentStatus?: string;
  }>({
    action: "recordPayment",
    token,
    rowNumber,
    totalAmount,
    paymentAmount,
    paymentMethod,
    notes
  });
}

export function getCustomerPaymentHistory(token: string) {
  return sendRequest<{
    success: boolean;
    message?: string;
    totalCollected: number;
    transactions: {
      date: string;
      dateKey: string;
      orderId: string;
      customerName: string;
      totalAmount: number;
      paymentReceived: number;
      paymentMethod: string;
      notes: string;
    }[];
  }>({
    action: "getPaymentHistory",
    token
  });
}

export function getProductionOrders(token: string) {
  return sendRequest<{
    success: boolean;
    message?: string;
    orders: {
      rowNumber: number;
      orderId: string;
      customerName: string;
      phone: string;
      product: string;
      quantity: number;
      details: string;
      orderDate: string;
      approvalStatus: string;
      orderStatus: string;
      expectedDelivery: string;
    }[];
  }>({
    action: "getProductionOrders",
    token
  });
}