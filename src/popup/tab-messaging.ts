import { DOM_EVENT_CHANNEL, MESSAGE_SOURCE } from "../shared/constants";
import type { ExtensionMessage } from "../shared/types";

const PAGE_MESSAGE_TIMEOUT_MS = 15000;

export async function sendTabMessage<T>(message: ExtensionMessage): Promise<T> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) {
    throw new Error("No active tab found");
  }

  try {
    return (await chrome.tabs.sendMessage(tab.id, message)) as T;
  } catch {
    return sendViaPageBridge<T>(tab.id, message);
  }
}

async function sendViaPageBridge<T>(tabId: number, message: ExtensionMessage): Promise<T> {
  const results = await chrome.scripting.executeScript({
    target: { tabId },
    world: "MAIN",
    func: bridgePageRequest,
    args: [DOM_EVENT_CHANNEL, message, PAGE_MESSAGE_TIMEOUT_MS],
  });

  const result = results[0]?.result;
  if (result === undefined) {
    throw new Error("Page bridge returned no result. Reload the PokéRogue tab.");
  }
  if (typeof result === "object" && result !== null && "error" in result) {
    throw new Error(String((result as { error: string }).error));
  }
  return result as T;
}

function bridgePageRequest(
  channel: string,
  message: ExtensionMessage,
  timeoutMs: number,
): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const requestId = crypto.randomUUID();
    const timer = window.setTimeout(() => {
      window.removeEventListener(channel, handler);
      reject(new Error("Timed out waiting for page hook"));
    }, timeoutMs);

    const handler = (event: Event) => {
      const detail = (event as CustomEvent<ExtensionMessage & { payload?: unknown }>).detail;
      if (!detail || detail.requestId !== requestId) {
        return;
      }
      if (detail.source !== "pokerogue-analytics:injected") {
        return;
      }

      window.clearTimeout(timer);
      window.removeEventListener(channel, handler);
      resolve(detail.payload);
    };

    window.addEventListener(channel, handler);
    window.dispatchEvent(
      new CustomEvent(channel, {
        detail: {
          ...message,
          source: message.source ?? "pokerogue-analytics:content",
          requestId,
        },
      }),
    );
  });
}

export async function syncActiveTabSettings(settings: unknown): Promise<void> {
  await sendTabMessage({
    source: MESSAGE_SOURCE.POPUP,
    type: "SETTINGS_SYNC",
    payload: settings,
  });
}
