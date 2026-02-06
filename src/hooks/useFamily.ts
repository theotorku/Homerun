import { useCallback, useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import type { Family, Role } from "../types";
import { useErrorHandler } from "./useErrorHandler";

interface FamilyState {
  family: Family | null;
  role: Role | null;
  loading: boolean;
  refresh: () => Promise<void>;
}

export const useFamily = (): FamilyState => {
  const [family, setFamily] = useState<Family | null>(null);
  const [role, setRole] = useState<Role | null>(null);
  const [loading, setLoading] = useState(true);
  const { handleErrorSilently } = useErrorHandler();

  const fetchFamily = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("family_members")
      .select("role, families ( id, name, invite_code, created_at )")
      .limit(1)
      .single();

    if (error || !data) {
      if (error) {
        handleErrorSilently(error, "Loading family information");
      }
      setFamily(null);
      setRole(null);
      setLoading(false);
      return;
    }

    setRole(data.role as Role);
    setFamily(data.families as unknown as Family);
    setLoading(false);
  }, [handleErrorSilently]);

  useEffect(() => {
    let mounted = true;

    const loadFamily = async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from("family_members")
        .select("role, families ( id, name, invite_code, created_at )")
        .limit(1)
        .single();

      if (!mounted) return;

      if (error || !data) {
        if (error) {
          handleErrorSilently(error, "Loading family information");
        }
        setFamily(null);
        setRole(null);
        setLoading(false);
        return;
      }

      setRole(data.role as Role);
      setFamily(data.families as unknown as Family);
      setLoading(false);
    };

    loadFamily();

    return () => {
      mounted = false;
    };
  }, [handleErrorSilently]);

  return { family, role, loading, refresh: fetchFamily };
};