import { apiRequest } from "./queryClient";

// Helper to handle fetch responses and throw on errors
async function handleResponse(response: Response) {
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || `HTTP error ${response.status}`);
  }
  return response.json();
}

export const api = {
  auth: {
    register: async (data: {
      name: string;
      email: string;
      phone: string;
      password: string;
    }) => {
      return apiRequest("POST", "/api/auth/register", data);
    },
    login: async (data: { emailOrPhone: string; password: string }) => {
      return apiRequest("POST", "/api/auth/login", data);
    },
  },
  contacts: {
    add: async (email: string, token: string) => {
      const response = await fetch("/api/contacts", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ email }),
      });
      return handleResponse(response);
    },
    getAll: async (token: string) => {
      const response = await fetch("/api/contacts", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      return handleResponse(response);
    },
  },
  messages: {
    get: async (contactId: string, token: string) => {
      const response = await fetch(`/api/messages/${contactId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      return handleResponse(response);
    },
    send: async (
      data: { receiverId: string; messageText: string },
      token: string
    ) => {
      const response = await fetch("/api/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(data),
      });
      return handleResponse(response);
    },
  },
};
