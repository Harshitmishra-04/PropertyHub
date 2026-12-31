import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useAuth } from "./AuthContext";
import { apiDelete, apiGet, apiPatch, apiPost } from "@/lib/api";

export interface Lead {
  id: string;
  propertyId: string;
  propertyTitle: string;
  sellerId: string;
  sellerName: string;
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string;
  message?: string;
  status: "new" | "contacted" | "interested" | "not-interested" | "closed";
  createdAt: string;
  updatedAt: string;
  notes?: string;
}

interface LeadsContextType {
  leads: Lead[];
  loading: boolean;
  error: string | null;
  addLead: (lead: Omit<Lead, "id" | "createdAt" | "updatedAt" | "status">) => Promise<void>;
  updateLeadStatus: (leadId: string, status: Lead["status"], notes?: string) => Promise<void>;
  getLeadsBySeller: (sellerId: string) => Lead[];
  getLeadsByProperty: (propertyId: string) => Lead[];
  deleteLead: (leadId: string) => Promise<void>;
}

const LeadsContext = createContext<LeadsContextType | undefined>(undefined);

export const LeadsProvider = ({ children }: { children: ReactNode }) => {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const pending = useRef(new Set<string>());
  const previousUserId = useRef<string | null>(null);
  const { user } = useAuth();

  const fetchLeads = useCallback(async (signal?: AbortSignal) => {
    const nextUserId = user?.id ?? null;
    if (previousUserId.current !== nextUserId) {
      previousUserId.current = nextUserId;
      setLeads([]);
    }
    if (!user || (user.role !== "admin" && user.role !== "seller")) {
      setLeads([]);
      setLoading(false);
      setError(null);
      return;
    }
    setLoading(true);
    try {
      const result = await apiGet<Lead[]>("/leads", { signal });
      setLeads(result);
      setError(null);
    } catch (reason) {
      if (!(reason instanceof Error && reason.message === "Request cancelled")) setError(reason instanceof Error ? reason.message : "Could not load leads.");
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    const controller = new AbortController();
    void fetchLeads(controller.signal);
    return () => controller.abort();
  }, [fetchLeads]);

  const addLead = async (lead: Omit<Lead, "id" | "createdAt" | "updatedAt" | "status">) => {
    const key = `create:${lead.propertyId}`;
    if (pending.current.has(key)) return;
    pending.current.add(key);
    try {
      const { propertyTitle: _propertyTitle, sellerId: _sellerId, sellerName: _sellerName, ...buyerInput } = lead;
      const created = await apiPost<Lead>("/leads", {
        ...buyerInput,
        buyerName: lead.buyerName.trim(),
        buyerEmail: lead.buyerEmail.trim().toLowerCase(),
        buyerPhone: lead.buyerPhone.trim(),
        message: lead.message?.trim() || undefined,
      });
      if (user?.role === "admin" || (user?.role === "seller" && created.sellerId === user.id)) setLeads((current) => [created, ...current]);
      setError(null);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not submit inquiry.");
      throw reason;
    } finally {
      pending.current.delete(key);
    }
  };

  const updateLeadStatus = async (leadId: string, status: Lead["status"], notes?: string) => {
    if (pending.current.has(leadId)) return;
    pending.current.add(leadId);
    try {
      const updated = await apiPatch<Lead>(`/leads/${leadId}`, { status, ...(notes === undefined ? {} : { notes: notes.trim() }) });
      setLeads((current) => current.map((lead) => lead.id === leadId ? updated : lead));
      setError(null);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not update lead.");
      throw reason;
    } finally {
      pending.current.delete(leadId);
    }
  };

  const deleteLead = async (leadId: string) => {
    if (pending.current.has(leadId)) return;
    pending.current.add(leadId);
    try {
      await apiDelete(`/leads/${leadId}`);
      setLeads((current) => current.filter((lead) => lead.id !== leadId));
      setError(null);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not delete lead.");
      throw reason;
    } finally {
      pending.current.delete(leadId);
    }
  };

  return <LeadsContext.Provider value={{ leads, loading, error, addLead, updateLeadStatus, getLeadsBySeller: (id) => leads.filter((lead) => lead.sellerId === id), getLeadsByProperty: (id) => leads.filter((lead) => lead.propertyId === id), deleteLead }}>{children}</LeadsContext.Provider>;
};

export const useLeads = () => {
  const context = useContext(LeadsContext);
  if (!context) throw new Error("useLeads must be used within LeadsProvider");
  return context;
};
