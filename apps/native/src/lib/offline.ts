import AsyncStorage from "@react-native-async-storage/async-storage";
import { createAsyncStoragePersister } from "@tanstack/query-async-storage-persister";
import { onlineManager } from "@tanstack/react-query";
import * as Network from "expo-network";

export const CACHE_MAX_AGE = 7 * 24 * 60 * 60 * 1000;
export const CACHE_BUSTER = "1";

function isReachable(state: Network.NetworkState) {
  return state.isConnected !== false && state.isInternetReachable !== false;
}

onlineManager.setEventListener((setOnline) => {
  const subscription = Network.addNetworkStateListener((state) => {
    setOnline(isReachable(state));
  });

  void Network.getNetworkStateAsync().then((state) => {
    setOnline(isReachable(state));
  });

  return () => subscription.remove();
});

export const queryPersister = createAsyncStoragePersister({
  storage: AsyncStorage,
  key: "kivo-query-cache",
  throttleTime: 1000,
});

export const outboxStorage = {
  getItem: (key: string) => AsyncStorage.getItem(key),
  setItem: (key: string, value: string) => AsyncStorage.setItem(key, value),
  removeItem: (key: string) => AsyncStorage.removeItem(key),
};
