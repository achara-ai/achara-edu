import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { User, Session } from "@supabase/supabase-js";
import {guestExpired,guestEnd} from "@/lib/guestAccess";
import { supabase } from "@/integrations/supabase/client";

import {disablePushNotifications, isolatePushAccount} from "@/lib/pushNotifications";

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  session: null,
  loading: true,
  signOut: async () => {},
});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive=true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    function accept(next: Session | null) {
      if (!alive) return;
      clearTimeout(timer);
      if (guestExpired(next?.user)) {
        setSession(null);setUser(null);setLoading(false);
        // Defer auth calls outside Supabase's auth-state callback lock.
        timer=setTimeout(()=>void supabase.auth.signOut({scope:"local"}),0);
        return;
      }
      setSession(next);setUser(next?.user ?? null);setLoading(false);
      if(localStorage.getItem("achara-push-owner") && localStorage.getItem("achara-push-owner")!==next?.user.id) void isolatePushAccount(next?.user.id).catch(()=>console.warn("Push account cleanup failed"));
      if (next?.user.is_anonymous) {
        timer=setTimeout(()=>accept(next),Math.max(0,guestEnd(next.user)-Date.now()));
      }
    }
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, next) => accept(next));
    supabase.auth.getSession().then(({data:{session}})=>accept(session)).catch(()=>accept(null));
    return () => { alive=false;clearTimeout(timer);subscription.unsubscribe(); };
  }, []);

  const signOut = async () => {
    await disablePushNotifications().catch(()=>isolatePushAccount());
    await supabase.auth.signOut();
  };

  return (
    <AuthContext.Provider value={{ user, session, loading, signOut }}>
      {children}
    </AuthContext.Provider>
  );
};
