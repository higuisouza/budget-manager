import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useState } from "react";

const KEY = "kivo-last-wallet";

export function useLastWalletId() {
  const [id, setId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    void AsyncStorage.getItem(KEY)
      .then((stored) => {
        if (active) setId(stored);
      })
      .catch(() => undefined);

    return () => {
      active = false;
    };
  }, []);

  function remember(next: string) {
    setId(next);
    void AsyncStorage.setItem(KEY, next).catch(() => undefined);
  }

  return [id, remember] as const;
}
