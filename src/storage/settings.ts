import { STORAGE_KEYS } from "../shared/constants";

import { DEFAULT_SETTINGS, type ExtensionSettings } from "../shared/types";



export async function getSettings(): Promise<ExtensionSettings> {

  const stored = await chrome.storage.local.get([

    STORAGE_KEYS.DISCOVERY_MODE,

    STORAGE_KEYS.DEBUG_LOGGING,

    STORAGE_KEYS.COLLECTION_ENABLED,

    STORAGE_KEYS.OVERLAY_ENABLED,

    STORAGE_KEYS.OVERLAY_LEFT,

    STORAGE_KEYS.OVERLAY_TOP,

    STORAGE_KEYS.AUTO_EXPORT_ON_RUN_END,

    STORAGE_KEYS.AUTO_EXPORT_FORMAT,

  ]);



  const overlayLeftRaw = stored[STORAGE_KEYS.OVERLAY_LEFT];

  const overlayTopRaw = stored[STORAGE_KEYS.OVERLAY_TOP];



  return {

    discoveryModeEnabled: stored[STORAGE_KEYS.DISCOVERY_MODE] ?? DEFAULT_SETTINGS.discoveryModeEnabled,

    debugLoggingEnabled: stored[STORAGE_KEYS.DEBUG_LOGGING] ?? DEFAULT_SETTINGS.debugLoggingEnabled,

    collectionEnabled: stored[STORAGE_KEYS.COLLECTION_ENABLED] ?? DEFAULT_SETTINGS.collectionEnabled,

    overlayEnabled: stored[STORAGE_KEYS.OVERLAY_ENABLED] ?? DEFAULT_SETTINGS.overlayEnabled,

    overlayLeft: typeof overlayLeftRaw === "number" ? overlayLeftRaw : DEFAULT_SETTINGS.overlayLeft,

    overlayTop: typeof overlayTopRaw === "number" ? overlayTopRaw : DEFAULT_SETTINGS.overlayTop,

    autoExportOnRunEnd:
      stored[STORAGE_KEYS.AUTO_EXPORT_ON_RUN_END] ?? DEFAULT_SETTINGS.autoExportOnRunEnd,

    autoExportFormat:
      stored[STORAGE_KEYS.AUTO_EXPORT_FORMAT] === "json" ||
      stored[STORAGE_KEYS.AUTO_EXPORT_FORMAT] === "both"
        ? stored[STORAGE_KEYS.AUTO_EXPORT_FORMAT]
        : DEFAULT_SETTINGS.autoExportFormat,

  };

}



export async function updateSettings(partial: Partial<ExtensionSettings>): Promise<ExtensionSettings> {

  const updates: Record<string, boolean | number | null | string> = {};



  if (partial.discoveryModeEnabled !== undefined) {

    updates[STORAGE_KEYS.DISCOVERY_MODE] = partial.discoveryModeEnabled;

  }

  if (partial.debugLoggingEnabled !== undefined) {

    updates[STORAGE_KEYS.DEBUG_LOGGING] = partial.debugLoggingEnabled;

  }

  if (partial.collectionEnabled !== undefined) {

    updates[STORAGE_KEYS.COLLECTION_ENABLED] = partial.collectionEnabled;

  }

  if (partial.overlayEnabled !== undefined) {

    updates[STORAGE_KEYS.OVERLAY_ENABLED] = partial.overlayEnabled;

  }

  if (partial.overlayLeft !== undefined) {

    updates[STORAGE_KEYS.OVERLAY_LEFT] = partial.overlayLeft;

  }

  if (partial.overlayTop !== undefined) {

    updates[STORAGE_KEYS.OVERLAY_TOP] = partial.overlayTop;

  }

  if (partial.autoExportOnRunEnd !== undefined) {

    updates[STORAGE_KEYS.AUTO_EXPORT_ON_RUN_END] = partial.autoExportOnRunEnd;

  }

  if (partial.autoExportFormat !== undefined) {

    updates[STORAGE_KEYS.AUTO_EXPORT_FORMAT] = partial.autoExportFormat;

  }



  await chrome.storage.local.set(updates);

  return getSettings();

}



export function onSettingsChanged(

  listener: (settings: ExtensionSettings) => void,

): () => void {

  const handler = (

    changes: Record<string, chrome.storage.StorageChange>,

    areaName: string,

  ) => {

    if (areaName !== "local") {

      return;

    }



    const relevant = Object.keys(changes).some((key) =>

      Object.values(STORAGE_KEYS).includes(key as (typeof STORAGE_KEYS)[keyof typeof STORAGE_KEYS]),

    );



    if (relevant) {

      void getSettings().then(listener);

    }

  };



  chrome.storage.onChanged.addListener(handler);

  return () => chrome.storage.onChanged.removeListener(handler);

}

