/**
 * GENERATED FILE — do not edit.
 *
 * Assembled by scripts/build-client.mjs from lib/bridge/client.js (vendored
 * WorkBuddy bridge, MIT) followed by lib/client.js. Edit those, then
 * run `npm run build:client`.
 */

(function mountBundledBridgeClient() {
  var loader = window.__ModuleLoader__;
  if (loader === undefined || loader === null || typeof loader.load !== "function") return;
  var originalLoad = loader.load.bind(loader);
  var factories = new Map();
  window.__DSH_BUNDLED_BRIDGE_CLIENTS__ = factories;
  // Capture the bridge's factory and DO NOT forward it: forwarding a
  // registration the loader already holds makes it throw, which would abort this
  // script before this plugin's own id is registered.
  loader.load = function loadCaptured(spec) {
    if (spec !== null && typeof spec === "object" && typeof spec.id === "string") {
      factories.set(spec.id, spec.factory);
      return undefined;
    }
    return originalLoad(spec);
  };
  try {
    window.__ModuleLoader__.load({
    	id: "dsh-workbuddy-switcher-bridge",
    	factory: (require) => {
    		var module = { exports: {} };
    		var exports = module.exports;
    		Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
    		let react = require("react");
    		let react_jsx_runtime = require("react/jsx-runtime");
    		//#region src/status-paths.ts
    		/** Node-free constants and types shared by the Host and browser halves. */
    		/** Plugin-owned status endpoint consumed by its browser half. */
    		const WORKBUDDY_STATUS_PATH = "/plugins/dsh-workbuddy-switcher/status";
    		/**
    		* Plugin-owned probe control endpoint.
    		*
    		* Separate from the status route because it accepts writes: the status route's
    		* loopback Host/Origin guard protects against a DNS-rebinding *page*, which is
    		* not the same as authorizing a state-changing action. This route therefore
    		* also requires the in-process key the browser half receives with the status
    		* document.
    		*/
    		const WORKBUDDY_PROBE_PATH = "/plugins/dsh-workbuddy-switcher/probe";
    		/**
    		* The international (WorkBuddy AI) variant's own pair of routes.
    		*
    		* Kept as separate constants rather than a computed suffix so both halves
    		* reference literal strings: the browser bundle and the host bundle are built
    		* independently, and a shared expression is one build-config drift away from
    		* the desk asking a route the host never mounted.
    		*/
    		const WORKBUDDY_AI_STATUS_PATH = "/plugins/dsh-workbuddy-switcher/ai/status";
    		const WORKBUDDY_AI_PROBE_PATH = "/plugins/dsh-workbuddy-switcher/ai/probe";
    		/**
    		* Same-origin route backing the browser's update reminder.
    		*
    		* Read-only like the status route, so the same loopback Host/Origin gate
    		* applies; it answers public npm/GitHub metadata only and never token
    		* material.
    		*/
    		const WORKBUDDY_UPDATE_PATH = "/plugins/dsh-workbuddy-switcher/update";
    		/** Every reason code, for validation without trusting a wire value. */
    		const SIGNED_OUT_REASON_CODES = [
    			"no-credential",
    			"credential-region-mismatch",
    			"encrypted-credential-unreadable",
    			"electron-binary-not-found",
    			"electron-binary-ambiguous",
    			"electron-binary-unavailable",
    			"electron-path-invalid",
    			"electron-discovery-incomplete"
    		];
    		/** Whether a value is one of the closed set of signed-out reason codes. */
    		function isWorkBuddySignedOutReasonCode(value) {
    			return typeof value === "string" && SIGNED_OUT_REASON_CODES.includes(value);
    		}
    		//#endregion
    		//#region src/client/status-document.ts
    		/**
    		* Whether a parsed status response really is a status document.
    		*
    		* A 200 is not a promise about the body: it may be empty, literal `null`, a
    		* non-JSON page from a proxy, or an array. Both halves of the browser plugin
    		* read the same route, so both must agree on what is valid — storing an
    		* unreadable value puts something in state that the next render dereferences.
    		*
    		* The check is deliberately limited to the discriminator (plus `error`'s
    		* `message`, which the error paragraph renders): validating optional fields
    		* here would reject documents the host legitimately omits fields from.
    		*
    		* `reasonCode` is therefore *not* rejected here — a card renders `reason`
    		* either way — but every reader must narrow it with
    		* `isWorkBuddySignedOutReasonCode` before branching on it, since the wire
    		* value is not guaranteed to be inside the enum.
    		*/
    		function isWorkBuddyWebStatus(value) {
    			if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
    			const wrapped = value;
    			const status = wrapped["status"];
    			if (status === "signed-out" || status === "signed-in") return true;
    			return status === "error" && typeof wrapped["message"] === "string";
    		}
    		//#endregion
    		//#region src/client/WorkBuddyPluginCard.tsx
    		/**
    		* WorkBuddy status card, rendered on whichever settings surface the host
    		* provides: dispatched directly by DSH 0.1.5's settings Plugins tab (one card
    		* per variant), or mounted by the bundle configuration page DSH 0.1.6+'s
    		* Plugins page renders. The component itself is surface-agnostic — its props
    		* are only the injected copy and variant.
    		*/
    		/** CN WorkBuddy; the plugin's long-standing card and default. */
    		const CN_CARD_VARIANT = {
    			id: "workbuddy",
    			titleKey: "title",
    			introKey: "intro",
    			signedOutKey: "signedOutHint",
    			statusPath: WORKBUDDY_STATUS_PATH,
    			probePath: WORKBUDDY_PROBE_PATH,
    			appName: "WorkBuddy",
    			unavailableKey: "assistUnavailableCN",
    			creditPrefix: "WB."
    		};
    		/** International WorkBuddy AI. */
    		const AI_CARD_VARIANT = {
    			id: "workbuddy-ai",
    			titleKey: "titleAI",
    			introKey: "introAI",
    			signedOutKey: "signedOutHintAI",
    			statusPath: WORKBUDDY_AI_STATUS_PATH,
    			probePath: WORKBUDDY_AI_PROBE_PATH,
    			appName: "WorkBuddy AI",
    			unavailableKey: "assistUnavailableAI",
    			creditPrefix: "WB AI."
    		};
    		/** Both cards, in display order. */
    		const CARD_VARIANTS = [CN_CARD_VARIANT, AI_CARD_VARIANT];
    		const POLL_INTERVAL_MS = 6e4;
    		/**
    		* The reason codes whose failures the Agent assist block covers: the plugin
    		* cannot reach a decryption program, for any of the five reasons in §5.5.
    		*
    		* This is the *only* place the card decides whether the block applies. It
    		* branches on the code, never on `reason` text: the prose is written for a
    		* human and is expected to change, so matching it would silently stop
    		* matching after any wording edit.
    		*
    		* `encrypted-credential-unreadable` is deliberately absent — the app was found
    		* and ran, so "look for the app" is not the fix for it.
    		*/
    		const ASSIST_REASON_CODES = [
    			"electron-binary-not-found",
    			"electron-binary-ambiguous",
    			"electron-binary-unavailable",
    			"electron-path-invalid",
    			"electron-discovery-incomplete"
    		];
    		/** Locale key for one failure's summary inside the Agent prompt. */
    		function assistSummaryKey(code, variant) {
    			switch (code) {
    				case "electron-binary-not-found": return "assistNotFound";
    				case "electron-binary-ambiguous": return "assistAmbiguous";
    				case "electron-discovery-incomplete": return "assistIncomplete";
    				case "electron-path-invalid": return "assistPathInvalid";
    				default: return variant.unavailableKey;
    			}
    		}
    		/** Copy text to the clipboard, reporting whether it worked. */
    		async function copyPrompt(text) {
    			try {
    				if (navigator.clipboard?.writeText === void 0) return false;
    				await navigator.clipboard.writeText(text);
    				return true;
    			} catch {
    				return false;
    			}
    		}
    		/**
    		* The Agent assist block for a path failure: what is wrong, one copyable
    		* request, and a re-check. Rendered only for the codes above.
    		*/
    		function AssistBlock({ t, variant, failureSummary, busy, onRecheck }) {
    			const [copied, setCopied] = (0, react.useState)(false);
    			const [copyFailed, setCopyFailed] = (0, react.useState)(false);
    			const prompt = t("assistantPrompt", {
    				appName: variant.appName,
    				failureSummary
    			});
    			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
    				style: assistStyle,
    				children: [
    					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("h4", {
    						style: assistHeadingStyle,
    						children: t("assistantHeading")
    					}),
    					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
    						style: bodyStyle$1,
    						children: t("assistantIntro")
    					}),
    					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
    						style: assistPromptRowStyle,
    						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
    							style: assistPromptStyle,
    							children: prompt
    						}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
    							type: "button",
    							style: buttonStyle$2,
    							onClick: () => {
    								(async () => {
    									const ok = await copyPrompt(prompt);
    									setCopied(ok);
    									setCopyFailed(!ok);
    								})();
    							},
    							children: t("assistantCopy")
    						})]
    					}),
    					copied ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
    						style: assistFeedbackStyle,
    						role: "status",
    						children: t("assistantCopied")
    					}) : null,
    					copyFailed ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
    						style: assistFeedbackStyle,
    						role: "status",
    						children: t("assistantCopyFailed")
    					}) : null,
    					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
    						style: bodyStyle$1,
    						children: t("assistantAfter")
    					}),
    					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
    						style: rowStyle$1,
    						children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
    							type: "button",
    							style: buttonStyle$2,
    							disabled: busy,
    							onClick: onRecheck,
    							children: busy ? t("assistantRechecking") : t("assistantRecheck")
    						})
    					})
    				]
    			});
    		}
    		const cardStyle = {
    			overflow: "hidden",
    			border: "1px solid var(--dsw-alias-border-l2)",
    			borderRadius: 10,
    			background: "var(--dsw-alias-bg-module-platform)",
    			listStyle: "none"
    		};
    		const headerStyle = {
    			boxSizing: "border-box",
    			width: "100%",
    			display: "flex",
    			alignItems: "center",
    			justifyContent: "space-between",
    			gap: 16,
    			border: 0,
    			padding: "13px 14px",
    			background: "transparent",
    			color: "var(--dsw-alias-label-primary)",
    			font: "inherit",
    			textAlign: "left",
    			cursor: "pointer"
    		};
    		const headTextStyle = {
    			display: "flex",
    			minWidth: 0,
    			flexDirection: "column",
    			gap: 3
    		};
    		const nameStyle = {
    			fontSize: 14,
    			lineHeight: "20px",
    			fontWeight: 600
    		};
    		const descriptionStyle = {
    			fontSize: 13,
    			lineHeight: "18px",
    			color: "var(--dsw-alias-label-tertiary)"
    		};
    		const chevronStyle = {
    			flex: "0 0 auto",
    			fontSize: 18,
    			lineHeight: 1,
    			transition: "transform 120ms ease"
    		};
    		const cardBodyStyle = {
    			borderTop: "1px solid var(--dsw-alias-border-l2)",
    			padding: "16px 14px 18px"
    		};
    		const bodyStyle$1 = {
    			margin: 0,
    			fontSize: 14,
    			lineHeight: "22px",
    			color: "var(--dsw-alias-label-secondary)"
    		};
    		const rowStyle$1 = {
    			display: "flex",
    			alignItems: "center",
    			justifyContent: "space-between",
    			flexWrap: "wrap",
    			gap: 12
    		};
    		const statusStyle = {
    			display: "flex",
    			alignItems: "center",
    			gap: 9,
    			fontSize: 15,
    			fontWeight: 500,
    			color: "var(--dsw-alias-label-primary)"
    		};
    		const buttonStyle$2 = {
    			boxSizing: "border-box",
    			minHeight: 34,
    			padding: "6px 14px",
    			border: "1px solid var(--dsw-alias-border-l2)",
    			borderRadius: 18,
    			background: "var(--dsw-alias-bg-layer-1)",
    			color: "var(--dsw-alias-label-primary)",
    			font: "inherit",
    			fontSize: 14,
    			cursor: "pointer"
    		};
    		const errorStyle = {
    			...bodyStyle$1,
    			color: "var(--dsw-alias-state-error-primary)"
    		};
    		const noticeStyle = {
    			display: "flex",
    			flexDirection: "column",
    			gap: 2,
    			padding: "10px 12px",
    			borderRadius: 8,
    			border: "1px solid",
    			fontSize: 13,
    			lineHeight: "18px"
    		};
    		const noticeDetailStyle = {
    			fontSize: 12,
    			lineHeight: "16px",
    			opacity: .8
    		};
    		const urgentNoticeStyle = {
    			background: "var(--dsw-alias-state-warn-tertiary, #fff4e5)",
    			borderColor: "var(--dsw-alias-state-warn-primary, #d97706)",
    			color: "var(--dsw-alias-label-primary)"
    		};
    		const warnNoticeStyle = {
    			background: "var(--dsw-alias-bg-l2, #f6f7f9)",
    			borderColor: "var(--dsw-alias-border-l2)",
    			color: "var(--dsw-alias-label-primary)"
    		};
    		const quotaListStyle = {
    			display: "flex",
    			flexDirection: "column",
    			gap: 18,
    			paddingTop: 2
    		};
    		const quotaGroupStyle = {
    			display: "flex",
    			flexDirection: "column",
    			gap: 10
    		};
    		const quotaTitleStyle = {
    			margin: 0,
    			fontSize: 14,
    			lineHeight: "20px",
    			fontWeight: 600,
    			color: "var(--dsw-alias-label-primary)"
    		};
    		const quotaLabelStyle = {
    			display: "flex",
    			justifyContent: "space-between",
    			gap: 12,
    			fontSize: 13,
    			lineHeight: "20px",
    			color: "var(--dsw-alias-label-secondary)"
    		};
    		const modelBadgeStyle = {
    			display: "flex",
    			alignItems: "center",
    			gap: 6,
    			flexWrap: "wrap"
    		};
    		const modelOfferStyle = {
    			display: "flex",
    			flexDirection: "column",
    			gap: 2
    		};
    		const modelRateStyle = {
    			fontSize: 12,
    			lineHeight: "18px",
    			color: "var(--dsw-alias-label-tertiary)"
    		};
    		const contextPreferenceStyle = {
    			display: "flex",
    			alignItems: "flex-start",
    			gap: 9,
    			padding: "10px 12px",
    			border: "1px solid var(--dsw-alias-border-l2)",
    			borderRadius: 8,
    			color: "var(--dsw-alias-label-primary)",
    			fontSize: 13,
    			lineHeight: "20px"
    		};
    		const contextPreferenceCopyStyle = {
    			display: "flex",
    			flexDirection: "column",
    			gap: 2
    		};
    		/**
    		* The Agent assist block. Sits beside the existing error line rather than
    		* replacing it: the short diagnosis stays the headline, this adds the way out.
    		*/
    		const assistStyle = {
    			display: "flex",
    			flexDirection: "column",
    			gap: 10,
    			padding: "12px 14px",
    			marginTop: 12,
    			border: "1px solid var(--dsw-alias-border-l2)",
    			borderRadius: 10,
    			background: "var(--dsw-alias-bg-layer-2, rgba(0, 0, 0, 0.04))"
    		};
    		const assistHeadingStyle = {
    			margin: 0,
    			fontSize: 14,
    			lineHeight: "20px",
    			fontWeight: 600,
    			color: "var(--dsw-alias-label-primary)"
    		};
    		const assistPromptRowStyle = {
    			display: "flex",
    			flexWrap: "wrap",
    			alignItems: "flex-start",
    			gap: 8,
    			padding: "8px 9px 8px 11px",
    			borderRadius: 7,
    			background: "var(--dsw-alias-bg-layer-1)"
    		};
    		const assistPromptStyle = {
    			flex: "1 1 220px",
    			minWidth: 0,
    			margin: 0,
    			color: "var(--dsw-alias-label-primary)",
    			fontSize: 12,
    			lineHeight: "19px",
    			whiteSpace: "pre-wrap",
    			overflowWrap: "anywhere",
    			userSelect: "text"
    		};
    		const assistFeedbackStyle = {
    			margin: 0,
    			fontSize: 12,
    			lineHeight: "19px",
    			color: "var(--dsw-alias-label-secondary)"
    		};
    		/**
    		* Left half of one merged context/visibility row: the visibility checkbox (when
    		* the account has one) beside the model's name and rate. Kept as a flex span so
    		* the capacity column stays flush right no matter how long the name runs.
    		*/
    		const contextRowMainStyle = {
    			display: "flex",
    			alignItems: "center",
    			gap: 9,
    			minWidth: 0
    		};
    		const modelBadgeChipStyle = {
    			padding: "1px 8px",
    			borderRadius: 999,
    			fontSize: 11,
    			lineHeight: "18px",
    			background: "var(--dsw-alias-state-success-subtle, rgba(34, 160, 107, 0.12))",
    			color: "var(--dsw-alias-state-success-primary, #22a06b)"
    		};
    		/**
    		* Chip for a probe that came back `non-validating`.
    		*
    		* Amber rather than the success green: the upstream accepted a sentinel effort,
    		* which tells us it does not check the parameter — not that any level works.
    		* The state is an observation, and it used to share the green chip with the
    		* verified levels, which read as "these are the supported levels".
    		*/
    		const probeChipNotValidatingStyle = {
    			padding: "1px 8px",
    			borderRadius: 999,
    			fontSize: 11,
    			lineHeight: "18px",
    			background: "var(--dsw-alias-state-warning-subtle, rgba(214, 142, 23, 0.14))",
    			color: "var(--dsw-alias-state-warning-primary, #b26a00)"
    		};
    		/** Chip for a probe that never produced an answer (cancelled or failed). */
    		const probeChipUnknownStyle = {
    			padding: "1px 8px",
    			borderRadius: 999,
    			fontSize: 11,
    			lineHeight: "18px",
    			background: "var(--dsw-alias-fill-tertiary, rgba(127, 127, 127, 0.12))",
    			color: "var(--dsw-alias-label-tertiary, #8a8a8a)"
    		};
    		/** Pick the chip style that matches what the observation actually says. */
    		function probeChipStyleFor(result) {
    			if (result.validation === "validating" && result.efforts.length > 0) return modelBadgeChipStyle;
    			if (result.validation === "non-validating") return probeChipNotValidatingStyle;
    			return probeChipUnknownStyle;
    		}
    		/**
    		* Localize an upstream promotional badge label, with an unknown-badge fallback.
    		*
    		* The CN catalog spells badges in Chinese (`限时免费`, `夜间折扣`); the
    		* international document's `modelPromotions` carries English (`Free now`). Both
    		* are mapped so the same promotion reads consistently in either UI language,
    		* and anything else passes through verbatim — an unrecognized badge is still
    		* information the upstream chose to show.
    		*/
    		function modelBadgeLabel(badge, t) {
    			if (badge === "限时免费") return t("badgeLimitedFree");
    			if (badge === "夜间折扣") return t("badgeNightDiscount");
    			if (badge === "夜间免费") return t("badgeNightFree");
    			if (badge === "独家限免") return t("badgeExclusiveFree");
    			if (badge === "Free now") return t("badgeFreeNow");
    			return badge;
    		}
    		/**
    		* Upstream badge labels that already say "you pay nothing", in either language.
    		*
    		* The catalog reports both `free: true` and a promotional badge for the same
    		* row (`hy3` carries `限时免费`, `step-5-preview` carries `独家限免`). Rendering
    		* the generic free chip on top of those printed the same fact twice and, worse,
    		* pushed the second chip past the row's horizontal budget — it collapsed into a
    		* sliver instead of wrapping. One chip per row is enough: a badge that already
    		* states the offer is preferred over the bare "Free".
    		*/
    		const FREE_STATEMENT_BADGES = /* @__PURE__ */ new Set([
    			"限时免费",
    			"夜间免费",
    			"独家限免",
    			"Free now"
    		]);
    		/** Whether a row still needs the generic free chip next to its badges. */
    		function needsFreeChip(free, badges) {
    			if (free !== true) return false;
    			return !(badges ?? []).some((badge) => FREE_STATEMENT_BADGES.has(badge));
    		}
    		const progressTrackStyle = {
    			height: 8,
    			overflow: "hidden",
    			borderRadius: 999,
    			background: "var(--dsw-alias-bg-layer-2, rgba(0, 0, 0, 0.08))"
    		};
    		/**
    		* Inline confirmation box for a paid detection. Replaces the previous
    		* `window.confirm`: the decision is one line plus two buttons, and a modal
    		* alert for that is heavier than the action it guards.
    		*/
    		const confirmBoxStyle = {
    			display: "flex",
    			flexDirection: "column",
    			gap: 10,
    			padding: "10px 12px",
    			border: "1px solid var(--dsw-alias-border-l2)",
    			borderRadius: 8,
    			background: "var(--dsw-alias-bg-layer-1)"
    		};
    		const confirmRowStyle$1 = {
    			display: "flex",
    			justifyContent: "flex-end",
    			gap: 8
    		};
    		/** One probeable model's row: name on the left, state and action on the right. */
    		const probeRowStyle = {
    			display: "flex",
    			alignItems: "center",
    			justifyContent: "space-between",
    			gap: 12
    		};
    		const probeRowEndStyle = {
    			display: "inline-flex",
    			alignItems: "center",
    			gap: 8,
    			flex: "0 0 auto"
    		};
    		/**
    		* Tab strip for the card body. Kept visually light — a full pill would compete
    		* with the section headings, and the card is already the densest surface the
    		* plugin owns.
    		*/
    		const tabBarStyle = {
    			display: "flex",
    			gap: 4,
    			marginTop: 4,
    			borderBottom: "1px solid var(--dsw-alias-border-l2)"
    		};
    		const tabStyle = {
    			padding: "6px 12px",
    			border: 0,
    			borderBottom: "2px solid transparent",
    			background: "transparent",
    			color: "var(--dsw-alias-label-tertiary)",
    			font: "inherit",
    			fontSize: 13,
    			lineHeight: "20px",
    			cursor: "pointer"
    		};
    		const tabActiveStyle = {
    			borderBottom: "2px solid var(--dsw-alias-brand-primary)",
    			color: "var(--dsw-alias-label-primary)",
    			fontWeight: 600
    		};
    		const tabPanelStyle = {
    			display: "flex",
    			flexDirection: "column",
    			gap: 18,
    			paddingTop: 16
    		};
    		/**
    		* Primary action of the inline confirmation. Fill and text colour come from the
    		* theme as a pair: `brand-primary` is a light accent here, so pairing it with a
    		* hardcoded white would render white-on-white.
    		*/
    		const primaryButtonStyle$2 = {
    			...buttonStyle$2,
    			border: "1px solid var(--dsw-alias-button-primary-fill)",
    			background: "var(--dsw-alias-button-primary-fill)",
    			color: "var(--dsw-alias-label-primary-foreground)"
    		};
    		function progressFillStyle(percent) {
    			return {
    				width: `${Math.max(0, Math.min(100, percent))}%`,
    				height: "100%",
    				borderRadius: "inherit",
    				background: "var(--dsw-alias-brand-primary, #1677ff)"
    			};
    		}
    		/**
    		* Status dot colour. Takes `'loading'` as well as the document's own states:
    		* before the first response the card knows nothing about the account, so it must
    		* not borrow the signed-out grey — that would read as "nothing is wrong, nobody
    		* is signed in" when the truth is "not read yet".
    		*/
    		function dotStyle(status) {
    			return {
    				width: 9,
    				height: 9,
    				borderRadius: "50%",
    				flex: "0 0 auto",
    				background: status === "signed-in" ? "var(--dsw-alias-state-success-primary, #22a06b)" : status === "error" ? "var(--dsw-alias-state-error-primary, #d92d20)" : "var(--dsw-alias-label-dimmed, #9aa0a6)"
    			};
    		}
    		function formatNumber(value) {
    			return new Intl.NumberFormat(void 0).format(value);
    		}
    		function formatTime(ms) {
    			return new Intl.DateTimeFormat(void 0, {
    				dateStyle: "medium",
    				timeStyle: "short"
    			}).format(new Date(ms));
    		}
    		function formatCycleReset(time) {
    			const parsed = Date.parse(time);
    			if (!Number.isNaN(parsed)) return formatTime(parsed);
    			return time;
    		}
    		/**
    		* A warning that credit is about to lapse.
    		*
    		* The total alone cannot express this: a package expiring in an hour and one
    		* expiring next month both render as "500 credit", so a user watching only the
    		* total loses the first one silently. The banner names the amount, the package
    		* count and the soonest expiry, and escalates 7d → 24h.
    		*
    		* Only future horizons are covered: the billing query behind this returns
    		* `valid` + `usedUp` packages from the current time forward, so an
    		* already-lapsed package never reaches here.
    		*
    		* Renders nothing when the upstream reported no end times at all — absence of
    		* expiry data is not evidence that nothing expires, so the component stays
    		* silent rather than reassuring.
    		*/
    		function ExpiryNotice({ expiry, t }) {
    			const { within24h, within7d } = expiry;
    			let message;
    			let soonest;
    			let tone;
    			if (within24h.packages > 0) {
    				message = t("expiryWarningSoon", {
    					total: formatNumber(Math.round(within24h.total * 100) / 100),
    					packages: String(within24h.packages)
    				});
    				soonest = within24h.earliestEndTimeMs;
    				tone = urgentNoticeStyle;
    			} else if (within7d.packages > 0) {
    				message = t("expiryWarningWeek", {
    					total: formatNumber(Math.round(within7d.total * 100) / 100),
    					packages: String(within7d.packages)
    				});
    				soonest = within7d.earliestEndTimeMs;
    				tone = warnNoticeStyle;
    			} else return null;
    			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
    				style: {
    					...noticeStyle,
    					...tone
    				},
    				role: "status",
    				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: message }), soonest === void 0 ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
    					style: noticeDetailStyle,
    					children: t("expiryExpiresAt", { time: formatTime(soonest) })
    				})]
    			});
    		}
    		/**
    		* One billing package as a labeled progress bar.
    		*
    		* A package whose allowance the upstream never reported (`size` not positive)
    		* has no percentage to state. It must not fall back to 100%: the plugin would be
    		* claiming a full quota it knows nothing about, which is the opposite of the
    		* honest "remaining N" line printed below it. Unknown size therefore renders the
    		* percent slot as unknown copy and an unfilled, indeterminate track.
    		*/
    		function CreditBar({ label, remain, size, unlimited, t }) {
    			if (unlimited === true) {
    				const quotaText = t("unlimitedQuota");
    				return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
    					style: quotaGroupStyle,
    					children: [
    						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
    							style: quotaLabelStyle,
    							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: label }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: quotaText })]
    						}),
    						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
    							style: progressTrackStyle,
    							role: "progressbar",
    							"aria-label": label,
    							"aria-valuetext": quotaText
    						}),
    						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
    							style: bodyStyle$1,
    							children: quotaText
    						})
    					]
    				});
    			}
    			const sizeKnown = size > 0;
    			const detail = sizeKnown ? t("exactRemaining", {
    				remain: formatNumber(remain),
    				size: formatNumber(size)
    			}) : t("creditPackageUnknownSize", { remain: formatNumber(remain) });
    			const percent = sizeKnown ? remain / size * 100 : void 0;
    			const display = percent === void 0 ? t("percentUnknown") : t("percentRemaining", { percent: new Intl.NumberFormat(void 0, { maximumFractionDigits: 1 }).format(percent) });
    			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
    				style: quotaGroupStyle,
    				children: [
    					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
    						style: quotaLabelStyle,
    						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: label }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: display })]
    					}),
    					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
    						style: progressTrackStyle,
    						role: "progressbar",
    						"aria-label": label,
    						...percent === void 0 ? { "aria-valuetext": detail } : {
    							"aria-valuemin": 0,
    							"aria-valuemax": 100,
    							"aria-valuenow": percent
    						},
    						children: percent === void 0 ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", { style: progressFillStyle(percent) })
    					}),
    					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
    						style: bodyStyle$1,
    						children: detail
    					})
    				]
    			});
    		}
    		/**
    		* One model offer row: name, promotional badges, and the billing rate.
    		*
    		* The rate sits under the name rather than beside it because the row already
    		* spends its horizontal budget on badges; stacking keeps long model names and
    		* several badges from squeezing the rate into an ellipsis.
    		*/
    		function ModelOfferRow({ model, t }) {
    			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
    				style: modelOfferStyle,
    				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
    					style: quotaLabelStyle,
    					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: model.name }), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
    						style: modelBadgeStyle,
    						children: [model.badges?.map((badge) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
    							style: modelBadgeChipStyle,
    							children: modelBadgeLabel(badge, t)
    						}, badge)), needsFreeChip(model.free, model.badges) ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
    							style: modelBadgeChipStyle,
    							children: t("freeModel")
    						}) : null]
    					})]
    				}), model.credits === void 0 ? model.rateUnknown === true ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
    					style: modelRateStyle,
    					children: t("rateUnknown")
    				}) : null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
    					style: modelRateStyle,
    					children: t("rate", { rate: model.credits })
    				})]
    			});
    		}
    		/**
    		* Context window and model visibility, one row per catalog model.
    		*
    		* The list is driven by the full current catalog, not by context metadata:
    		* hiding a model is a statement about the picker, and a model without a
    		* declared window is still hideable — its row just shows an em dash where the
    		* capacity would be. Rows with a window keep the original ordering (largest
    		* first); rows without one trail at the end in catalog order.
    		*
    		* Each row is one <label>, so the checkbox is named by its row without a
    		* duplicated aria string. The checkbox state comes from the status document
    		* only — no optimistic flip — so a save that fails leaves the box where the
    		* host's truth says it is, next to the failure notice `control` records.
    		* Checkboxes render only when the document carries a visibility section (a
    		* signed-in account with a stable user id); a uid-less credential shows the
    		* plain capacity list rather than editing a bucket every such account would
    		* share.
    		*
    		* Purely a report of the upstream's own numbers otherwise. The plugin offers
    		* no tier picker: the CN catalog declares one capacity per model and publishes
    		* no alternatives, so a menu there would mean inventing client-side policy.
    		* The international document does declare alternatives (`supportedLengths`),
    		* and they are shown as a secondary figure rather than merged into one number —
    		* the default is the budget actually requested, while the larger value is a
    		* ceiling the upstream would accept.
    		*/
    		function ContextTable({ models, t, useMaximumContextWindow, contextPreferenceDisabled, onUseMaximumContextWindow, visibility, visibilityControlsDisabled, visibilityToggling, onVisibilityToggle }) {
    			const rows = [...models ?? []].sort((a, b) => {
    				if (a.contextWindow === void 0) return b.contextWindow === void 0 ? 0 : 1;
    				if (b.contextWindow === void 0) return -1;
    				return b.contextWindow - a.contextWindow;
    			});
    			const canSelectMaximum = rows.some((model) => model.maxContextWindow !== void 0 && model.maxContextWindow > (model.defaultContextWindow ?? model.contextWindow ?? 0));
    			const showPreference = onUseMaximumContextWindow !== void 0 && (canSelectMaximum || useMaximumContextWindow === true);
    			if (rows.length === 0 && !showPreference) return null;
    			const hidden = new Set(visibility?.disabled ?? []);
    			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
    				style: quotaListStyle,
    				children: [
    					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("h3", {
    						style: quotaTitleStyle,
    						children: t("contextHeading")
    					}),
    					showPreference && onUseMaximumContextWindow !== void 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
    						style: contextPreferenceStyle,
    						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
    							type: "checkbox",
    							checked: useMaximumContextWindow === true,
    							disabled: contextPreferenceDisabled,
    							onChange: (event) => {
    								onUseMaximumContextWindow(event.currentTarget.checked);
    							}
    						}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
    							style: contextPreferenceCopyStyle,
    							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: t("useMaximumContextWindow") }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
    								style: modelRateStyle,
    								children: t("useMaximumContextWindowHint")
    							})]
    						})]
    					}) : null,
    					visibility === void 0 ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
    						style: bodyStyle$1,
    						children: t("visibilityIntro")
    					}),
    					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
    						style: quotaGroupStyle,
    						children: rows.map((model) => {
    							const capacity = model.contextWindow;
    							const alternative = capacity !== void 0 && model.maxContextWindow !== void 0 && model.maxContextWindow > capacity ? model.maxContextWindow : void 0;
    							return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("label", {
    								style: quotaLabelStyle,
    								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
    									style: contextRowMainStyle,
    									children: [visibility === void 0 ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
    										type: "checkbox",
    										checked: !hidden.has(model.id),
    										disabled: visibilityControlsDisabled || visibilityToggling.has(model.id),
    										onChange: (event) => {
    											onVisibilityToggle?.(model.id, event.currentTarget.checked);
    										}
    									}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
    										style: modelOfferStyle,
    										children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
    											style: modelBadgeStyle,
    											children: [
    												/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: model.name }),
    												model.badges?.map((badge) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
    													style: modelBadgeChipStyle,
    													children: modelBadgeLabel(badge, t)
    												}, badge)),
    												needsFreeChip(model.free, model.badges) ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
    													style: modelBadgeChipStyle,
    													children: t("freeModel")
    												}) : null
    											]
    										}), model.credits === void 0 ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
    											style: modelRateStyle,
    											children: model.credits
    										})]
    									})]
    								}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
    									style: modelOfferStyle,
    									children: [capacity === void 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
    										style: modelRateStyle,
    										"aria-label": t("contextUnknown"),
    										children: "—"
    									}) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
    										style: { textAlign: "right" },
    										children: formatTokens(capacity)
    									}), alternative !== void 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
    										style: modelRateStyle,
    										children: t("contextUpTo", { size: formatTokens(alternative) })
    									}) : capacity !== void 0 && model.defaultContextWindow !== void 0 && model.defaultContextWindow < capacity ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
    										style: modelRateStyle,
    										children: t("contextDefault", { size: formatTokens(model.defaultContextWindow) })
    									}) : null]
    								})]
    							}, model.id);
    						})
    					})
    				]
    			});
    		}
    		/**
    		* Compact token count for display: the catalog's own round numbers (`200000`,
    		* `1000000`) read better as `200K` / `1M`, and no precision is lost because
    		* these values are always whole thousands.
    		*/
    		function formatTokens(tokens) {
    			if (tokens >= 1e6 && tokens % 1e6 === 0) return `${tokens / 1e6}M`;
    			if (tokens >= 1e3 && tokens % 1e3 === 0) return `${tokens / 1e3}K`;
    			return String(tokens);
    		}
    		/**
    		* Reasoning-effort detection section: consent switches, per-model detection,
    		* and the recorded observations.
    		*
    		* Two deliberate UX rules from the plan (§3.1, §3.2):
    		* - the confirmation is shown *before* any request, and its copy states the
    		*   credit caveat;
    		* - a `non-validating` result is presented as an observation about the
    		*   parameter ("this model does not check it"), never as a statement that a
    		*   level is unsupported.
    		*/
    		function ProbeSection({ probe, models, t, onDetect, onClear, busy }) {
    			const [pending, setPending] = (0, react.useState)();
    			const [runningModel, setRunningModel] = (0, react.useState)();
    			(0, react.useEffect)(() => {
    				if (pending !== void 0 && !probe.candidates.includes(pending)) setPending(void 0);
    			}, [pending, probe.candidates]);
    			const runningArmed = (0, react.useRef)(false);
    			(0, react.useEffect)(() => {
    				if (runningModel === void 0) return;
    				if (busy || probe.running) {
    					runningArmed.current = true;
    					return;
    				}
    				if (!runningArmed.current) return;
    				runningArmed.current = false;
    				setRunningModel(void 0);
    			}, [
    				runningModel,
    				busy,
    				probe.running
    			]);
    			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
    				style: quotaListStyle,
    				children: [
    					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("h3", {
    						style: quotaTitleStyle,
    						children: t("probeHeading")
    					}),
    					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
    						style: bodyStyle$1,
    						children: t("probeIntro")
    					}),
    					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
    						style: bodyStyle$1,
    						children: t("probeConsentHint")
    					}),
    					probe.running ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
    						style: bodyStyle$1,
    						children: t("probeRunningGeneric")
    					}) : null,
    					probe.candidates.length === 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
    						style: bodyStyle$1,
    						children: t("probeResultEmpty")
    					}) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
    						style: quotaGroupStyle,
    						children: probe.candidates.map((id) => {
    							const result = probe.results.find((entry) => entry.id === id);
    							const row = models?.find((model) => model.id === id);
    							const name = row?.name ?? result?.name ?? id;
    							const declared = (row?.declaredEfforts?.length ?? 0) > 0 ? row.declaredEfforts.join(" / ") : row?.defaultEffort;
    							return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
    								style: modelOfferStyle,
    								children: [
    									/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
    										style: probeRowStyle,
    										children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: name }), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
    											style: probeRowEndStyle,
    											children: [result === void 0 ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
    												style: probeChipStyleFor(result),
    												children: result.validation === "validating" && result.efforts.length > 0 ? result.efforts.join(" / ") : result.validation === "non-validating" ? t("probeResultNotValidating") + (declared === void 0 ? "" : t("probeDeclaredSuffix", { levels: declared })) : t("probeResultUnknown")
    											}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
    												type: "button",
    												style: buttonStyle$2,
    												disabled: probe.running || busy,
    												onClick: () => {
    													setPending(id);
    												},
    												children: runningModel === id ? t("probeRunning", { model: name }) : t(result === void 0 ? "probeStart" : "probeRedetect")
    											})]
    										})]
    									}),
    									result === void 0 ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
    										style: modelRateStyle,
    										children: t("probeResultAt", { time: formatTime(result.probedAt) })
    									}),
    									pending === id ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
    										style: confirmBoxStyle,
    										children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
    											style: bodyStyle$1,
    											children: t("probeConfirmBody", { model: name })
    										}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
    											style: confirmRowStyle$1,
    											children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
    												type: "button",
    												style: buttonStyle$2,
    												onClick: () => {
    													setPending(void 0);
    												},
    												children: t("cancel")
    											}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
    												type: "button",
    												style: primaryButtonStyle$2,
    												disabled: probe.running || busy,
    												onClick: () => {
    													setRunningModel(id);
    													setPending(void 0);
    													onDetect(id);
    												},
    												children: t("probeConfirmAction")
    											})]
    										})]
    									}) : null
    								]
    							}, id);
    						})
    					}),
    					probe.results.length === 0 ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
    						type: "button",
    						style: buttonStyle$2,
    						disabled: busy,
    						onClick: () => {
    							onClear();
    						},
    						children: t("probeClear")
    					})
    				]
    			});
    		}
    		/** Render WorkBuddy sign-in state and credit as one expandable card. */
    		function WorkBuddyPluginCard({ t, variant = CN_CARD_VARIANT }) {
    			if (t === void 0) throw new Error("WorkBuddy plugin card requires its translation function");
    			const [open, setOpen] = (0, react.useState)(false);
    			/**
    			* The document to render. `undefined` means *not read yet*, which is a
    			* distinct state from "signed out": seeding this with a signed-out document
    			* told an already-signed-in user they were signed out for the whole first
    			* round trip (and forever, if the read never settled).
    			*/
    			const [status, setStatus] = (0, react.useState)();
    			/**
    			* Whether the last **successful** read found a usable credential.
    			*
    			* Kept apart from `status` because the poll's liveness must depend on what the
    			* account actually is, not on what the card last displayed: a failed read
    			* leaves this untouched, so a transient failure cannot disarm the interval,
    			* while a genuine signed-out answer still stops it.
    			*
    			* `undefined` therefore means "no successful read yet", which is also the
    			* condition that decides whether a failed read has anything to preserve.
    			*/
    			const [signedIn, setSignedIn] = (0, react.useState)();
    			/**
    			* Why the most recent read failed, when it did. Rendered as a notice beside
    			* whatever document is still on screen, rather than replacing it.
    			*/
    			const [readFailure, setReadFailure] = (0, react.useState)();
    			const [busy, setBusy] = (0, react.useState)(false);
    			/**
    			* The model ids whose visibility writes are in flight, empty when none are.
    			* Deliberately NOT the card-wide `busy` (that flag drives the Refresh
    			* buttons' labels, which must not claim a refresh the user never pressed)
    			* and deliberately per-row rather than whole-list: a visibility write only
    			* adds or removes one model's id, so the rows are independent — locking
    			* every checkbox for one row's write made the whole list visibly blink for
    			* no correctness gain. A set, because two writes can be open at once when
    			* the user moves down the list; only the rows being written lock.
    			*/
    			const [togglingModels, setTogglingModels] = (0, react.useState)(() => /* @__PURE__ */ new Set());
    			const [tab, setTab] = (0, react.useState)("status");
    			const mounted = (0, react.useRef)(true);
    			/**
    			* Identity of the newest read that may write. Assigned when a read *starts*,
    			* so a response is superseded by anything begun after it — "the response whose
    			* request started last wins". Without this, a slow poll begun before a manual
    			* action could settle after the action's own refresh and restore the older
    			* document.
    			*/
    			const readSeq = (0, react.useRef)(0);
    			/** Manual requests in flight, so unmount can abort them like the poll's. */
    			const manualControllers = (0, react.useRef)(/* @__PURE__ */ new Set());
    			(0, react.useEffect)(() => {
    				mounted.current = true;
    				return () => {
    					mounted.current = false;
    					for (const controller of manualControllers.current) controller.abort();
    					manualControllers.current.clear();
    				};
    			}, []);
    			/** Register a manual request's controller so unmount aborts it. */
    			const trackController = (0, react.useCallback)(() => {
    				const controller = new AbortController();
    				manualControllers.current.add(controller);
    				return controller;
    			}, []);
    			/**
    			* Read the status document and apply it under the two policies the card's
    			* correctness rests on:
    			*
    			* - a non-document body (empty, `null`, a non-JSON page) is a failed read, not
    			*   something to store and then dereference in the render;
    			* - a failed read never discards a document already on screen. It is recorded
    			*   and shown as a notice beside that document; only when nothing has been
    			*   read yet does the failure itself become the rendered state.
    			*
    			* Returns whether this read produced the current document.
    			*/
    			const refresh = (0, react.useCallback)(async (signal) => {
    				const seq = ++readSeq.current;
    				const current = () => mounted.current && signal?.aborted !== true && seq === readSeq.current;
    				try {
    					const response = await fetch(variant.statusPath, {
    						headers: { accept: "application/json" },
    						credentials: "same-origin",
    						...signal === void 0 ? {} : { signal }
    					});
    					const value = await response.json().catch(() => void 0);
    					if (!response.ok) throw new Error(`HTTP ${response.status}`);
    					if (!isWorkBuddyWebStatus(value)) throw new Error(t("statusResponseInvalid"));
    					if (!current()) return false;
    					setStatus(value);
    					if (value.status === "signed-in") setSignedIn(true);
    					else if (value.status === "signed-out") setSignedIn(false);
    					setReadFailure(void 0);
    					return true;
    				} catch (error) {
    					const message = error instanceof Error ? error.message : t("requestFailed");
    					if (current()) {
    						setReadFailure(message);
    						setStatus((previous) => previous === void 0 ? {
    							status: "error",
    							message
    						} : previous);
    					}
    					return false;
    				}
    			}, [t, variant.statusPath]);
    			(0, react.useEffect)(() => {
    				if (!open) return;
    				const controller = new AbortController();
    				refresh(controller.signal);
    				return () => {
    					controller.abort();
    				};
    			}, [open, refresh]);
    			(0, react.useEffect)(() => {
    				if (!open || signedIn === false) return;
    				const controller = new AbortController();
    				const timer = window.setInterval(() => {
    					refresh(controller.signal);
    				}, POLL_INTERVAL_MS);
    				return () => {
    					window.clearInterval(timer);
    					controller.abort();
    				};
    			}, [
    				open,
    				refresh,
    				signedIn
    			]);
    			const manualRefresh = async () => {
    				setBusy(true);
    				const controller = trackController();
    				try {
    					await refresh(controller.signal);
    				} finally {
    					manualControllers.current.delete(controller);
    					if (mounted.current) setBusy(false);
    				}
    			};
    			/**
    			* Ask the host to re-read the credential and re-fetch this variant's catalog.
    			*
    			* Shares the probe route's key and guards: it is a write that spends an
    			* upstream request, so it does not belong on the read-only status GET. A
    			* failure is surfaced through the refreshed document's `catalog.error` rather
    			* than thrown away, so the reason survives the round trip.
    			*/
    			const refreshModels = (0, react.useCallback)(async () => {
    				const key = status?.status === "signed-in" ? status.probeKey : void 0;
    				if (key === void 0) return;
    				setBusy(true);
    				const controller = trackController();
    				try {
    					const response = await fetch(variant.probePath, {
    						method: "POST",
    						headers: {
    							"Content-Type": "application/json",
    							"X-WorkBuddy-Probe-Key": key
    						},
    						credentials: "same-origin",
    						signal: controller.signal,
    						body: JSON.stringify({ action: "refresh" })
    					});
    					if (!response.ok) throw new Error(`HTTP ${response.status}`);
    				} catch (error) {
    					if (mounted.current && controller.signal.aborted !== true) setReadFailure(error instanceof Error ? error.message : t("requestFailed"));
    					manualControllers.current.delete(controller);
    					return;
    				} finally {
    					if (mounted.current) setBusy(false);
    				}
    				try {
    					await refresh(controller.signal);
    				} finally {
    					manualControllers.current.delete(controller);
    				}
    			}, [
    				refresh,
    				status,
    				t,
    				trackController,
    				variant.probePath
    			]);
    			/**
    			* Run one control action and refresh the card's state afterwards.
    			*
    			* The key travels in a header, not the body: it authorizes the write, and
    			* the host never accepts a prompt, a sentinel, or a model outside its own
    			* catalog from here.
    			*/
    			const control = (0, react.useCallback)(async (action) => {
    				const key = status?.status === "signed-in" ? status.probeKey : void 0;
    				if (key === void 0) return;
    				const visibility = action.action === "set-model-visibility";
    				if (visibility) setTogglingModels((previous) => new Set(previous).add(action.model));
    				else setBusy(true);
    				const controller = trackController();
    				try {
    					const response = await fetch(variant.probePath, {
    						method: "POST",
    						headers: {
    							"Content-Type": "application/json",
    							"X-Workbuddy-Probe-Key": key
    						},
    						credentials: "same-origin",
    						signal: controller.signal,
    						body: JSON.stringify(action)
    					});
    					const value = await response.json().catch(() => void 0);
    					if (!response.ok) {
    						const message = typeof value === "object" && value !== null && "error" in value ? String(value["error"]) : `HTTP ${response.status}`;
    						throw new Error(message);
    					}
    					if ((action.action === "set-maximum-context-window" || action.action === "set-model-visibility") && (typeof value !== "object" || value === null || value["state"] !== "updated")) {
    						const state = typeof value === "object" && value !== null ? value["state"] : void 0;
    						if (action.action === "set-model-visibility" && state === "stale-account") {
    							await refresh(controller.signal);
    							throw new Error(t("visibilityStaleAccount"));
    						}
    						const reason = typeof value === "object" && value !== null && "reason" in value ? String(value["reason"]) : t("requestFailed");
    						throw new Error(reason);
    					}
    					await refresh(controller.signal);
    				} catch (error) {
    					if (mounted.current && controller.signal.aborted !== true) setReadFailure(error instanceof Error ? error.message : t("requestFailed"));
    				} finally {
    					manualControllers.current.delete(controller);
    					if (!mounted.current) return;
    					if (visibility) setTogglingModels((previous) => {
    						const next = new Set(previous);
    						next.delete(action.model);
    						return next;
    					});
    					else setBusy(false);
    				}
    			}, [
    				refresh,
    				status,
    				t,
    				trackController,
    				variant.probePath
    			]);
    			/**
    			* Start a detection. Confirmation happens inline in the section, so this is
    			* only ever called after the user has already agreed.
    			*/
    			const confirmDetect = (0, react.useCallback)((modelId) => {
    				control({
    					action: "probe",
    					model: modelId
    				});
    			}, [control]);
    			const title = t(variant.titleKey);
    			/**
    			* The failure the assist block covers, when this document has one. Computed
    			* once so the block and the header's refresh button agree on whether the
    			* block owns the re-check action — showing both would put two buttons with
    			* the same effect side by side.
    			*/
    			const assistCode = status?.status === "signed-out" && isWorkBuddySignedOutReasonCode(status.reasonCode) && ASSIST_REASON_CODES.includes(status.reasonCode) ? status.reasonCode : void 0;
    			const label = status === void 0 ? t("loading") : status.status === "signed-in" ? status.nickname === void 0 ? t("signedInAs", { nickname: "" }).trimEnd().replace(/[:：]$/, "") : t("signedInAs", { nickname: status.nickname }) : status.status === "error" ? t("requestFailed") : t("signedOut");
    			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("li", {
    				style: cardStyle,
    				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
    					type: "button",
    					style: headerStyle,
    					"aria-expanded": open,
    					"aria-label": `${t(open ? "collapse" : "expand")}: ${title}`,
    					onClick: () => {
    						setOpen(!open);
    					},
    					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
    						style: headTextStyle,
    						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
    							style: nameStyle,
    							children: title
    						}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
    							style: descriptionStyle,
    							children: t(variant.introKey)
    						})]
    					}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
    						"aria-hidden": "true",
    						style: {
    							...chevronStyle,
    							transform: open ? "rotate(180deg)" : "none"
    						},
    						children: "⌄"
    					})]
    				}), open ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
    					style: cardBodyStyle,
    					children: [
    						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("h3", {
    							style: quotaTitleStyle,
    							children: t("accountHeading")
    						}),
    						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
    							style: rowStyle$1,
    							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
    								style: statusStyle,
    								role: "status",
    								"aria-busy": status === void 0,
    								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
    									"aria-hidden": "true",
    									style: dotStyle(status === void 0 ? "loading" : status.status)
    								}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: label })]
    							}), assistCode === void 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
    								type: "button",
    								style: buttonStyle$2,
    								disabled: busy,
    								onClick: () => {
    									manualRefresh();
    								},
    								children: busy ? t("refreshing") : t("refresh")
    							}) : null]
    						}),
    						readFailure === void 0 || signedIn === void 0 ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
    							style: errorStyle,
    							children: t("statusRefreshFailed", { message: readFailure })
    						}),
    						status?.status === "signed-in" ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [
    							status.expiresAt === void 0 ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
    								style: bodyStyle$1,
    								children: t("accessTokenExpires", { time: formatTime(status.expiresAt) })
    							}),
    							status.catalog === void 0 ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
    								style: rowStyle$1,
    								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
    									style: bodyStyle$1,
    									children: [status.catalog.source === "live" && status.catalog.fetchedAt !== void 0 ? t("catalogLive", { time: formatTime(status.catalog.fetchedAt) }) : status.catalog.source === "saved" && status.catalog.fetchedAt !== void 0 ? t("catalogSaved", { time: formatTime(status.catalog.fetchedAt) }) : t("catalogFallback"), status.catalog.appVersion === void 0 ? "" : ` · ${t("catalogAppVersion", { version: status.catalog.appVersion })}`]
    								}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
    									type: "button",
    									style: buttonStyle$2,
    									disabled: busy,
    									onClick: () => {
    										refreshModels();
    									},
    									children: busy ? t("refreshingModels") : t("refreshModels")
    								})]
    							}),
    							status.catalog?.error === void 0 ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
    								style: errorStyle,
    								children: t("catalogError", { message: status.catalog.error })
    							}),
    							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
    								role: "tablist",
    								style: tabBarStyle,
    								children: [
    									"status",
    									"context",
    									"details"
    								].map((id) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
    									type: "button",
    									role: "tab",
    									"aria-selected": tab === id,
    									onClick: () => {
    										setTab(id);
    									},
    									style: {
    										...tabStyle,
    										...tab === id ? tabActiveStyle : {}
    									},
    									children: t(id === "status" ? "tabStatus" : id === "context" ? "tabContext" : "tabDetails")
    								}, id))
    							}),
    							tab === "status" ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
    								style: tabPanelStyle,
    								children: [
    									status.credits === void 0 ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
    										style: quotaListStyle,
    										children: [
    											status.credits.expiry === void 0 ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)(ExpiryNotice, {
    												expiry: status.credits.expiry,
    												t
    											}),
    											/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
    												style: rowStyle$1,
    												children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("h3", {
    													style: quotaTitleStyle,
    													children: t("creditsHeading")
    												}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
    													style: bodyStyle$1,
    													children: status.credits.unlimited === true ? t("creditsTotalUnlimited") : t("creditsTotal", { total: formatNumber(status.credits.total) })
    												})]
    											}),
    											status.credits.cycleResetTime === void 0 ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
    												style: descriptionStyle,
    												children: t("cycleResetAt", { time: formatCycleReset(status.credits.cycleResetTime) })
    											})
    										]
    									}),
    									status.creditsError === void 0 ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
    										style: errorStyle,
    										children: t("creditsError", { message: status.creditsError })
    									}),
    									status.probe === void 0 ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)(ProbeSection, {
    										probe: status.probe,
    										models: status.models,
    										t,
    										busy,
    										onDetect: confirmDetect,
    										onClear: () => {
    											control({ action: "clear" });
    										}
    									})
    								]
    							}) : tab === "context" ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
    								style: tabPanelStyle,
    								children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(ContextTable, {
    									models: status.models,
    									t,
    									contextPreferenceDisabled: busy,
    									...variant.id === AI_CARD_VARIANT.id && status.useMaximumContextWindow !== void 0 ? {
    										useMaximumContextWindow: status.useMaximumContextWindow,
    										onUseMaximumContextWindow: (enabled) => {
    											control({
    												action: "set-maximum-context-window",
    												enabled
    											});
    										}
    									} : {},
    									visibility: status.visibility,
    									visibilityControlsDisabled: busy,
    									visibilityToggling: togglingModels,
    									onVisibilityToggle: (modelId, visible) => {
    										control({
    											action: "set-model-visibility",
    											model: modelId,
    											visible,
    											account: status.visibility?.account ?? ""
    										});
    									}
    								})
    							}) : /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
    								style: tabPanelStyle,
    								children: [status.credits === void 0 ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
    									style: quotaListStyle,
    									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("h3", {
    										style: quotaTitleStyle,
    										children: t("creditsDetailHeading")
    									}), status.credits.accounts.filter((account) => account.packageName === "enterprise" || account.remain > 0 || account.unlimited === true).map((account, index) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)(CreditBar, {
    										label: account.packageName === "enterprise" ? t("packageEnterprise") : account.packageName,
    										remain: account.remain,
    										size: account.size,
    										unlimited: account.unlimited,
    										t
    									}, `${account.packageName}-${String(index)}`))]
    								}), status.models === void 0 || status.models.length === 0 ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
    									style: quotaListStyle,
    									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("h3", {
    										style: quotaTitleStyle,
    										children: t("modelsHeading")
    									}), status.models.filter((model) => model.free === true || (model.badges?.length ?? 0) > 0).map((model) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)(ModelOfferRow, {
    										model,
    										t
    									}, model.id))]
    								})]
    							})
    						] }) : null,
    						status?.status === "signed-out" ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
    							style: status.reason === void 0 ? bodyStyle$1 : errorStyle,
    							children: status.reason ?? t(variant.signedOutKey)
    						}), assistCode === void 0 ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)(AssistBlock, {
    							t,
    							variant,
    							failureSummary: status.reason ?? t(assistSummaryKey(assistCode, variant)),
    							busy,
    							onRecheck: () => {
    								manualRefresh();
    							}
    						})] }) : null,
    						status?.status === "error" ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
    							style: errorStyle,
    							children: status.message
    						}) : null
    					]
    				}) : null]
    			});
    		}
    		//#endregion
    		//#region src/client/WorkBuddyProbeControl.tsx
    		/**
    		* Per-model reasoning-effort entry beside the Composer's model selector.
    		*
    		* Interaction follows the Fast Mode control `dsh-codex-connect` ships in this
    		* same seat, which is the established shape for composer chrome here:
    		*
    		* - a **static inline label** next to the icon names the feature ("Reasoning
    		*   levels"), set smaller and dimmer than the surrounding chrome so it reads as
    		*   an annotation on the icon. It never carries state: the verified levels
    		*   already appear in the model dropdown (the adapter exposes them as
    		*   selectable efforts), so repeating them here would duplicate the real answer
    		*   and make the label's width jump as results change.
    		* - a **hover/focus tooltip** carries the state and the click's purpose, the way
    		*   Fast Mode's tooltip explains its current speed.
    		* - the **confirmation** is a small bubble anchored to the control, not a
    		*   `window.confirm`. Probing spends real credit, so a confirmation stays — but
    		*   it belongs next to the thing it acts on, sized to one line plus two small
    		*   buttons.
    		* - a **credit badge** (#99): the account's remaining balance as one tiny
    		*   annotation on the same seat, read from the same status document as the
    		*   probe entry. Hidden whenever the document has no answer (signed-out,
    		*   error, missing `credits`); zero is a real balance and is shown, `unlimited`
    		*   renders as ∞ rather than as 0. The badge is why the control stays mounted
    		*   for non-candidate models: the probe entry alone is what disappears for
    		*   them.
    		* - a **↻ beside the badge** is the only re-read after the mount fetch: there
    		*   is no interval and no focus polling, because every status GET also queries
    		*   billing upstream and the balance should not refresh behind the user's
    		*   back. A failed manual read hides the balance rather than passing the old
    		*   one off as current; a click also picks up probes started elsewhere, which
    		*   is the reconcile the removed poll used to provide.
    		*
    		* @module dsh-workbuddy-switcher/client/probe-control
    		*/
    		/**
    		* The card (and therefore the routes) a selected provider belongs to.
    		*
    		* The control serves both WorkBuddy providers from one seat, so the provider id
    		* is what selects the status and probe endpoints. Returning `undefined` for any
    		* other provider is what keeps the icon off every non-WorkBuddy model.
    		*/
    		function cardVariantFor(provider) {
    			return CARD_VARIANTS.find((card) => card.id === provider);
    		}
    		const wrapperStyle = {
    			display: "inline-flex",
    			position: "relative",
    			alignItems: "center",
    			transform: "translateY(2px)",
    			marginRight: -8
    		};
    		const buttonStyle$1 = {
    			display: "inline-flex",
    			alignItems: "center",
    			justifyContent: "center",
    			gap: 2,
    			height: 30,
    			padding: "0 6px",
    			border: 0,
    			borderRadius: 8,
    			background: "transparent",
    			color: "var(--dsw-alias-label-secondary)",
    			font: "inherit",
    			whiteSpace: "nowrap",
    			cursor: "pointer"
    		};
    		/**
    		* The inline label. Smaller and dimmer than the surrounding chrome on purpose:
    		* it names the feature, so it should read as an annotation attached to the icon
    		* rather than compete with the adjacent model selector.
    		*/
    		const labelStyle = {
    			fontSize: 11,
    			lineHeight: "16px",
    			color: "var(--dsw-alias-label-tertiary)"
    		};
    		/**
    		* The credit badge (#99). The same annotation register as {@link labelStyle} —
    		* small and dim, on the model name's side of the seat — so a changing balance
    		* reads as a note on the selection, not composer chrome of its own.
    		*/
    		const creditStyle = {
    			fontSize: 11,
    			lineHeight: "16px",
    			color: "var(--dsw-alias-label-tertiary)",
    			whiteSpace: "nowrap",
    			padding: "0 4px 0 0"
    		};
    		/**
    		* The badge's ↻ (#99): the only re-read after the mount fetch. An icon-only
    		* button in the same dim register, so it reads as part of the annotation
    		* rather than a fourth composer control.
    		*/
    		const refreshStyle = {
    			display: "inline-flex",
    			alignItems: "center",
    			justifyContent: "center",
    			width: 20,
    			height: 20,
    			padding: 0,
    			border: 0,
    			borderRadius: 6,
    			background: "transparent",
    			color: "var(--dsw-alias-label-tertiary)"
    		};
    		/** Tooltip bubble: the Fast Mode shape (nowrap, one line, above the control). */
    		const tooltipStyle = {
    			position: "absolute",
    			left: "50%",
    			bottom: "calc(100% + 8px)",
    			zIndex: 1e3,
    			transform: "translateX(-50%)",
    			padding: "4px 8px",
    			borderRadius: 6,
    			background: "var(--dsw-specific-tip, #1f2329)",
    			boxShadow: "var(--dsw-shadow-lv2)",
    			color: "var(--dsw-alias-label-primary, #fff)",
    			fontSize: 12,
    			lineHeight: "18px",
    			whiteSpace: "nowrap",
    			pointerEvents: "none"
    		};
    		/** Confirmation bubble: same anchor, but interactive and allowed to wrap. */
    		const confirmStyle = {
    			position: "absolute",
    			right: 0,
    			bottom: "calc(100% + 8px)",
    			zIndex: 1001,
    			display: "flex",
    			flexDirection: "column",
    			gap: 8,
    			width: 260,
    			padding: "10px 12px",
    			border: "1px solid var(--dsw-alias-border-l2)",
    			borderRadius: 8,
    			background: "var(--dsw-alias-bg-layer-1, #fff)",
    			boxShadow: "var(--dsw-shadow-lv2)",
    			color: "var(--dsw-alias-label-primary)",
    			fontSize: 12,
    			lineHeight: "18px"
    		};
    		const confirmRowStyle = {
    			display: "flex",
    			justifyContent: "flex-end",
    			gap: 8
    		};
    		const confirmButtonStyle = {
    			padding: "3px 10px",
    			border: "1px solid var(--dsw-alias-border-l2)",
    			borderRadius: 6,
    			background: "transparent",
    			color: "inherit",
    			font: "inherit",
    			fontSize: 12,
    			cursor: "pointer"
    		};
    		/**
    		* Primary action inside the confirmation bubble.
    		*
    		* The fill and its text colour must come as a pair: `brand-primary` resolves to
    		* a light accent in this theme, so hardcoding `color: #fff` on top of it renders
    		* white-on-white. `button-primary-fill` + `label-primary-foreground` is the
    		* theme's own pair for exactly this, and is what `dsh-codex-connect` uses for
    		* the same job.
    		*/
    		const primaryButtonStyle$1 = {
    			...confirmButtonStyle,
    			border: "1px solid var(--dsw-alias-button-primary-fill)",
    			background: "var(--dsw-alias-button-primary-fill)",
    			color: "var(--dsw-alias-label-primary-foreground)"
    		};
    		/**
    		* Result note: a single line + a dismiss button, anchored to the control's
    		* right side. Smaller than the confirmation bubble because it carries an
    		* *outcome*, not a *decision* — the work is done, the user only has to read
    		* and dismiss.
    		*/
    		const noteStyle = {
    			position: "absolute",
    			right: 0,
    			bottom: "calc(100% + 8px)",
    			zIndex: 1001,
    			display: "flex",
    			alignItems: "center",
    			gap: 12,
    			padding: "6px 10px",
    			border: "1px solid var(--dsw-alias-border-l2)",
    			borderRadius: 8,
    			background: "var(--dsw-alias-bg-layer-1)",
    			boxShadow: "var(--dsw-shadow-lv2)",
    			color: "var(--dsw-alias-label-primary)",
    			fontSize: 12,
    			lineHeight: "18px",
    			whiteSpace: "nowrap"
    		};
    		/**
    		* The note's dismiss action. Outlined rather than bare text: inside an already
    		* bordered bubble, an unbordered word does not read as something you can click.
    		* Matches the outlined pill convention the plugin's other secondary actions use.
    		*/
    		const noteDismissStyle = {
    			padding: "2px 8px",
    			border: "1px solid var(--dsw-alias-border-l2)",
    			borderRadius: 6,
    			background: "transparent",
    			color: "var(--dsw-alias-label-secondary)",
    			font: "inherit",
    			fontSize: 12,
    			lineHeight: "18px",
    			cursor: "pointer"
    		};
    		/**
    		* The feature's static inline label. Deliberately not a state readout — see the
    		* module comment.
    		*/
    		function useLabel(t) {
    			return t("probeLabel");
    		}
    		/** Pick the model's recorded observation out of the probe section. */
    		function resultFor(status, model) {
    			if (status.status !== "signed-in") return void 0;
    			return status.probe?.results.find((result) => result.id === model);
    		}
    		/**
    		* The credit badge's one line, or `undefined` whenever there is no honest
    		* answer to show (#99).
    		*
    		* Every non-answer collapses to hidden: a signed-out or errored document, a
    		* missing `credits` section (which is also all a `creditsError` leaves behind),
    		* or a total that is not a finite number — the status guard deliberately does
    		* not validate optional fields, so this narrows before reading. Zero is a real
    		* balance and is shown; `unlimited` renders as ∞, never as 0.
    		*/
    		function creditBadge(status, card, t) {
    			if (status === void 0 || status.status !== "signed-in") return void 0;
    			if (status.creditsError !== void 0) return void 0;
    			const credits = status.credits;
    			if (credits === void 0) return void 0;
    			const total = credits.unlimited === true ? "∞" : typeof credits.total === "number" && Number.isFinite(credits.total) ? new Intl.NumberFormat(void 0, { maximumFractionDigits: 2 }).format(credits.total) : void 0;
    			if (total === void 0) return void 0;
    			return t("composerCredit", {
    				prefix: card.creditPrefix,
    				total
    			});
    		}
    		/**
    		* The one-line tooltip: current state first, then what a click does — the same
    		* two-part shape Fast Mode uses.
    		*
    		* A recorded result outranks a remembered failure. `failed` only means "the last
    		* run from this control did not complete"; the host can record a result for the
    		* same model at any time (a detection started from the settings card, another
    		* conversation, or a finished sweep), and the levels the user paid for are the
    		* more useful answer than the stale failure. Failure copy is what remains when
    		* there is no result to report.
    		*/
    		function tooltipText(t, model, state) {
    			if (state.busy) return t("probeRunning", { model });
    			const result = state.result;
    			if (result !== void 0) {
    				if (result.validation === "validating" && result.efforts.length > 0) return t("probeTooltipVerified", { levels: result.efforts.join(" / ") });
    				if (result.validation === "non-validating") return t("probeTooltipNotValidating");
    				return t("probeTooltipRetry");
    			}
    			if (state.failed) return t("probeTooltipRetry");
    			return t("probeTooltipIdle", { model });
    		}
    		/** Model-independent shell: resolves the selection, then delegates per model. */
    		function WorkBuddyProbeControl({ directory, t }) {
    			const subscribe = (0, react.useCallback)((listener) => directory.subscribe(listener), [directory]);
    			const snapshot = (0, react.useCallback)(() => directory.getSnapshot(), [directory]);
    			const selection = (0, react.useSyncExternalStore)(subscribe, snapshot, snapshot).current;
    			if (selection == null) return null;
    			const card = cardVariantFor(selection.provider);
    			return card === void 0 ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)(ModelProbe, {
    				model: selection.model,
    				card,
    				label: useLabel(t),
    				t
    			}, `${card.id}:${selection.model}`);
    		}
    		function ModelProbe({ model, card, label, t }) {
    			const [status, setStatus] = (0, react.useState)();
    			const [busy, setBusy] = (0, react.useState)(false);
    			const [confirming, setConfirming] = (0, react.useState)(false);
    			const [tooltipVisible, setTooltipVisible] = (0, react.useState)(false);
    			const [failed, setFailed] = (0, react.useState)(false);
    			const [note, setNote] = (0, react.useState)();
    			/**
    			* A manual credit read failed (#99). The balance hides until a later read
    			* succeeds, so the old number can never pose as current; the probe state is
    			* untouched — the two features merely share one document.
    			*/
    			const [creditFailed, setCreditFailed] = (0, react.useState)(false);
    			/** Whether a manual credit refresh is in flight, for the ↻'s busy state. */
    			const [refreshing, setRefreshing] = (0, react.useState)(false);
    			const inFlight = (0, react.useRef)(false);
    			const refreshingRef = (0, react.useRef)(false);
    			const mounted = (0, react.useRef)(false);
    			const readSeq = (0, react.useRef)(0);
    			const tooltipId = (0, react.useId)();
    			const refresh = (0, react.useCallback)(async (signal) => {
    				const seq = ++readSeq.current;
    				const response = await fetch(card.statusPath, {
    					credentials: "same-origin",
    					cache: "no-store",
    					headers: { accept: "application/json" },
    					...signal === void 0 ? {} : { signal }
    				});
    				if (!response.ok) throw new Error(`HTTP ${response.status}`);
    				const value = await response.json().catch(() => void 0);
    				if (!isWorkBuddyWebStatus(value)) throw new Error(t("statusResponseInvalid"));
    				if (mounted.current && !signal?.aborted && seq === readSeq.current) {
    					setStatus(value);
    					setCreditFailed(false);
    				}
    			}, [card.statusPath, t]);
    			(0, react.useEffect)(() => {
    				mounted.current = true;
    				const controller = new AbortController();
    				refresh(controller.signal).catch(() => {});
    				return () => {
    					mounted.current = false;
    					controller.abort();
    				};
    			}, [refresh]);
    			/**
    			* The ↻'s action (#99): one manual re-read through the same status route.
    			*
    			* The guard is a ref, not the state: two clicks inside one act batch both
    			* see the same stale `refreshing` closure, and only a synchronous check can
    			* keep the second click from sending a second billing read.
    			*
    			* A failure hides the balance (see `creditFailed`) instead of leaving the old
    			* number on screen as though it were fresh — but only when the failed read is
    			* still the newest one (`refresh` bumped `readSeq` for it, and nothing newer
    			* has started since). An out-of-date manual failure racing a successful
    			* probe's trailing read must not hide the fresh balance that just arrived:
    			* `readSeq` is what decides, and `refresh` itself already clears the flag on
    			* any newer successful write.
    			*/
    			const checkNow = async () => {
    				if (refreshingRef.current) return;
    				refreshingRef.current = true;
    				setRefreshing(true);
    				const seqAtStart = readSeq.current + 1;
    				try {
    					await refresh();
    				} catch {
    					if (mounted.current && readSeq.current === seqAtStart) setCreditFailed(true);
    				} finally {
    					refreshingRef.current = false;
    					if (mounted.current) setRefreshing(false);
    				}
    			};
    			const probe = status?.status === "signed-in" ? status.probe : void 0;
    			const key = status?.status === "signed-in" ? status.probeKey : void 0;
    			const result = status === void 0 ? void 0 : resultFor(status, model);
    			const visible = probe?.candidates.includes(model) === true || result !== void 0;
    			(0, react.useEffect)(() => {
    				if (result !== void 0) setFailed(false);
    			}, [result]);
    			(0, react.useEffect)(() => {
    				setConfirming(false);
    				setNote(void 0);
    			}, [model]);
    			const detect = async () => {
    				if (key === void 0 || inFlight.current || probe?.running === true) return;
    				inFlight.current = true;
    				setNote(void 0);
    				setConfirming(false);
    				setBusy(true);
    				setFailed(false);
    				try {
    					const response = await fetch(card.probePath, {
    						method: "POST",
    						credentials: "same-origin",
    						headers: {
    							"Content-Type": "application/json",
    							"X-WorkBuddy-Probe-Key": key
    						},
    						body: JSON.stringify({
    							action: "probe",
    							model
    						})
    					});
    					const body = await response.json();
    					if (!response.ok || body.state !== "ok" || body.validation !== "validating" && body.validation !== "non-validating" || !Array.isArray(body.efforts) || !body.efforts.every((effort) => typeof effort === "string")) throw new Error("probe failed");
    					if (mounted.current) {
    						const completed = {
    							id: model,
    							name: model,
    							validation: body.validation,
    							efforts: body.efforts,
    							probedAt: Date.now()
    						};
    						setNote(completed);
    					}
    					refresh().catch(() => {});
    				} catch {
    					if (mounted.current) setFailed(true);
    				} finally {
    					inFlight.current = false;
    					if (mounted.current) setBusy(false);
    				}
    			};
    			const credit = creditFailed ? void 0 : creditBadge(status, card, t);
    			const text = tooltipText(t, model, {
    				busy,
    				result,
    				failed
    			});
    			const disabled = busy || probe?.running === true || key === void 0;
    			const showTooltip = tooltipVisible && !confirming && note === void 0;
    			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
    				style: wrapperStyle,
    				children: [
    					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
    						type: "button",
    						style: {
    							...refreshStyle,
    							opacity: refreshing ? .6 : 1,
    							cursor: refreshing ? "default" : "pointer"
    						},
    						title: t("composerCreditRefresh"),
    						"aria-label": t("composerCreditRefresh"),
    						"aria-busy": refreshing,
    						disabled: refreshing,
    						onClick: () => {
    							checkNow();
    						},
    						children: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("svg", {
    							width: "12",
    							height: "12",
    							viewBox: "0 0 24 24",
    							fill: "none",
    							stroke: "currentColor",
    							strokeWidth: "2",
    							strokeLinecap: "round",
    							strokeLinejoin: "round",
    							"aria-hidden": "true",
    							focusable: "false",
    							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", { d: "M20 12a8 8 0 1 1-2.34-5.66" }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", { d: "M20 4v4h-4" })]
    						})
    					}),
    					credit === void 0 ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
    						style: creditStyle,
    						children: credit
    					}),
    					visible && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
    						type: "button",
    						"aria-label": text,
    						"aria-describedby": showTooltip ? tooltipId : void 0,
    						"aria-busy": busy,
    						"aria-expanded": confirming,
    						disabled,
    						onClick: () => {
    							setConfirming(true);
    						},
    						onMouseEnter: () => {
    							setTooltipVisible(true);
    						},
    						onMouseLeave: () => {
    							setTooltipVisible(false);
    						},
    						onFocus: () => {
    							setTooltipVisible(true);
    						},
    						onBlur: () => {
    							setTooltipVisible(false);
    						},
    						style: {
    							...buttonStyle$1,
    							opacity: disabled && !confirming ? .6 : 1,
    							cursor: disabled ? "default" : "pointer"
    						},
    						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("svg", {
    							width: "16",
    							height: "16",
    							viewBox: "0 0 24 24",
    							fill: "none",
    							stroke: "currentColor",
    							strokeWidth: "1.6",
    							"aria-hidden": "true",
    							focusable: "false",
    							children: [
    								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("circle", {
    									cx: "12",
    									cy: "12",
    									r: "9"
    								}),
    								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("circle", {
    									cx: "12",
    									cy: "12",
    									r: "4"
    								}),
    								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", { d: "M12 12 20 4" }),
    								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("circle", {
    									cx: "12",
    									cy: "12",
    									r: "1"
    								})
    							]
    						}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
    							style: labelStyle,
    							children: label
    						})]
    					}),
    					visible && showTooltip && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
    						id: tooltipId,
    						role: "tooltip",
    						style: tooltipStyle,
    						children: text
    					}),
    					visible && confirming && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
    						style: confirmStyle,
    						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: t("probeBubbleBody") }), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
    							style: confirmRowStyle,
    							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
    								type: "button",
    								style: confirmButtonStyle,
    								onClick: () => {
    									setConfirming(false);
    								},
    								children: t("cancel")
    							}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
    								type: "button",
    								style: primaryButtonStyle$1,
    								onClick: () => {
    									detect();
    								},
    								children: t("probeConfirmAction")
    							})]
    						})]
    					}),
    					visible && note !== void 0 && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
    						role: "status",
    						"aria-live": "polite",
    						style: noteStyle,
    						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: noteText(t, note) }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
    							type: "button",
    							style: noteDismissStyle,
    							onClick: () => {
    								setNote(void 0);
    							},
    							children: t("probeNoteDismiss")
    						})]
    					})
    				]
    			});
    		}
    		/** Compose the one-line outcome string the note bubble shows. */
    		function noteText(t, result) {
    			if (result.validation === "validating" && result.efforts.length > 0) return t("probeNoteVerified", { levels: result.efforts.join(" / ") });
    			if (result.validation === "non-validating") return t("probeNoteNotValidating");
    			return t("probeNoteUnknown");
    		}
    		//#endregion
    		//#region src/update.ts
    		/**
    		* Public update metadata and bounded version checking for WorkBuddy Switcher.
    		*
    		* Two upstreams, strictly layered so the judgement never depends on the
    		* enrichment: npm's dist-tags decide whether a newer release exists, and only
    		* then is GitHub's release list consulted — one request that feeds both the
    		* "versions behind" count and the per-release notes. Every upstream answer is
    		* treated as untrusted input: bodies are size-capped while streaming, releases
    		* are re-validated on the browser side by {@link parseWorkBuddyUpdateResult}
    		* before anything renders.
    		*
    		* This module is host/browser shared and dependency-free by design (the client
    		* bundle's runtime imports stay React + local modules only).
    		*
    		* @module dsh-workbuddy-switcher/update
    		*/
    		const WORKBUDDY_REPOSITORY_URL = "https://github.com/ddGuo/dsh-workbuddy-switcher";
    		`${WORKBUDDY_REPOSITORY_URL.replace("https://github.com", "https://api.github.com/repos")}`;
    		const WORKBUDDY_RELEASE_PAGE_BASE = `${WORKBUDDY_REPOSITORY_URL}/releases/tag/`;
    		/** GitHub caps one page at 100 releases; ours is far below that today. */
    		const RELEASES_LIST_MAX = 100;
    		const RELEASE_NAME_MAX_CHARS = 200;
    		const RELEASE_NOTES_MAX_CHARS = 16e3;
    		/** Parse one exact SemVer version, accepting the conventional leading `v`. */
    		function parseWorkBuddyVersion(raw) {
    			if (typeof raw !== "string") return void 0;
    			const normalized = raw.startsWith("v") ? raw.slice(1) : raw;
    			const match = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?(?:\+[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/u.exec(normalized);
    			if (match === null) return void 0;
    			const rawPrerelease = match[4] === void 0 ? [] : match[4].split(".");
    			if (rawPrerelease.some((identifier) => /^\d+$/u.test(identifier) && !/^(0|[1-9]\d*)$/u.test(identifier))) return void 0;
    			const prerelease = rawPrerelease.map((identifier) => /^(0|[1-9]\d*)$/u.test(identifier) ? Number(identifier) : identifier);
    			if (prerelease.some((identifier) => typeof identifier === "number" && !Number.isSafeInteger(identifier))) return void 0;
    			const parsed = {
    				major: Number(match[1]),
    				minor: Number(match[2]),
    				patch: Number(match[3]),
    				prerelease
    			};
    			return [
    				parsed.major,
    				parsed.minor,
    				parsed.patch
    			].every(Number.isSafeInteger) ? parsed : void 0;
    		}
    		/**
    		* One canonical spelling per SemVer value: leading `v` and build metadata
    		* fold away, so `v0.6.4`, `0.6.4`, and `0.6.4+build` dedupe as one release.
    		* Returns `undefined` for unparseable input; callers drop those first.
    		*/
    		function canonicalWorkBuddyVersion(version) {
    			const parsed = parseWorkBuddyVersion(version);
    			if (parsed === void 0) return void 0;
    			return `${String(parsed.major)}.${String(parsed.minor)}.${String(parsed.patch)}` + (parsed.prerelease.length === 0 ? "" : `-${parsed.prerelease.join(".")}`);
    		}
    		function compareIdentifiers(left, right) {
    			if (typeof left === "number" && typeof right === "number") return left < right ? -1 : left > right ? 1 : 0;
    			if (typeof left === "number") return -1;
    			if (typeof right === "number") return 1;
    			return left < right ? -1 : left > right ? 1 : 0;
    		}
    		/** Compare two versions using SemVer precedence (build metadata ignored). */
    		function compareWorkBuddyVersions(left, right) {
    			const a = parseWorkBuddyVersion(left);
    			const b = parseWorkBuddyVersion(right);
    			if (a === void 0 || b === void 0) throw new TypeError("invalid WorkBuddy Switcher version");
    			for (const [aPart, bPart] of [
    				[a.major, b.major],
    				[a.minor, b.minor],
    				[a.patch, b.patch]
    			]) if (aPart !== bPart) return aPart < bPart ? -1 : 1;
    			if (a.prerelease.length === 0 && b.prerelease.length !== 0) return 1;
    			if (a.prerelease.length !== 0 && b.prerelease.length === 0) return -1;
    			for (let index = 0; index < Math.max(a.prerelease.length, b.prerelease.length); index += 1) {
    				const aPart = a.prerelease[index];
    				const bPart = b.prerelease[index];
    				if (aPart === void 0) return -1;
    				if (bPart === void 0) return 1;
    				const comparison = compareIdentifiers(aPart, bPart);
    				if (comparison !== 0) return comparison;
    			}
    			return 0;
    		}
    		/** Strip control characters, normalize newlines, and cap the length. */
    		function cleanReleaseText(value, maxLength) {
    			if (typeof value !== "string" || value.length === 0) return void 0;
    			const clean = value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/gu, "").replace(/\r\n?/gu, "\n").trim().slice(0, maxLength);
    			return clean.length === 0 ? void 0 : clean;
    		}
    		function cleanPublishedAt(value) {
    			return typeof value === "string" && /^\d{4}-\d{2}-\d{2}T/iu.test(value) ? value.slice(0, 64) : void 0;
    		}
    		function releasePageUrl(version) {
    			return `${WORKBUDDY_RELEASE_PAGE_BASE}v${version}`;
    		}
    		/**
    		* Validate a route response before the browser renders it. Same distrust as
    		* the host side: the versions must parse, `update-available` must still hold
    		* under a fresh comparison, the release URL must equal the one derived from
    		* the version, and every listed release must fall in (current, latest] — a
    		* host that invents content fails closed here.
    		*/
    		function parseWorkBuddyUpdateResult(value) {
    			if (typeof value !== "object" || value === null || Array.isArray(value)) return void 0;
    			const record = value;
    			const currentVersion = record["currentVersion"];
    			if (typeof currentVersion !== "string" || parseWorkBuddyVersion(currentVersion) === void 0) return void 0;
    			if (record["status"] === "unavailable") {
    				const reason = record["reason"];
    				return reason === "invalid-current-version" || reason === "registry-unavailable" || reason === "invalid-registry-response" ? {
    					status: "unavailable",
    					currentVersion,
    					reason
    				} : void 0;
    			}
    			const latestVersion = record["latestVersion"];
    			if (typeof latestVersion !== "string" || parseWorkBuddyVersion(latestVersion) === void 0) return void 0;
    			if (record["status"] === "up-to-date") return {
    				status: "up-to-date",
    				currentVersion,
    				latestVersion
    			};
    			if (record["status"] !== "update-available" || compareWorkBuddyVersions(latestVersion, currentVersion) <= 0) return void 0;
    			const expectedUrl = releasePageUrl(latestVersion);
    			if (record["releaseUrl"] !== expectedUrl) return void 0;
    			if (!Array.isArray(record["releases"]) || record["releases"].length > RELEASES_LIST_MAX) return void 0;
    			const seen = /* @__PURE__ */ new Set();
    			const releases = [];
    			for (const raw of record["releases"]) {
    				if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return void 0;
    				const entry = raw;
    				const version = entry["version"];
    				if (typeof version !== "string" || parseWorkBuddyVersion(version) === void 0) return void 0;
    				if (compareWorkBuddyVersions(version, currentVersion) <= 0 || compareWorkBuddyVersions(version, latestVersion) > 0) return void 0;
    				const canonical = canonicalWorkBuddyVersion(version);
    				if (canonical === void 0 || seen.has(canonical)) return void 0;
    				seen.add(canonical);
    				const name = cleanReleaseText(entry["name"], RELEASE_NAME_MAX_CHARS);
    				const notes = cleanReleaseText(entry["notes"], RELEASE_NOTES_MAX_CHARS);
    				const publishedAt = cleanPublishedAt(entry["publishedAt"]);
    				releases.push({
    					version,
    					...name === void 0 ? {} : { name },
    					...notes === void 0 ? {} : { notes },
    					...publishedAt === void 0 ? {} : { publishedAt }
    				});
    			}
    			const rawVersionsBehind = record["versionsBehind"];
    			if (rawVersionsBehind !== void 0 && (typeof rawVersionsBehind !== "number" || !Number.isSafeInteger(rawVersionsBehind) || rawVersionsBehind !== releases.length)) return void 0;
    			return {
    				status: "update-available",
    				currentVersion,
    				latestVersion,
    				releaseUrl: expectedUrl,
    				releases,
    				...rawVersionsBehind === void 0 ? {} : { versionsBehind: rawVersionsBehind }
    			};
    		}
    		//#endregion
    		//#region src/client/WorkBuddyUpdateNotice.tsx
    		/**
    		* The bottom-right update reminder: one floating panel, rendered only while a
    		* newer release exists and has not been dismissed. Each in-range release
    		* shows as a collapsed title row (our release titles are written as bilingual
    		* user-facing summaries, so the row doubles as the highlight line); opening
    		* one reveals its notes under the markdown whitelist below.
    		*/
    		const DEFAULT_T = (key, _params) => String(key);
    		const panelStyle = {
    			display: "flex",
    			flexDirection: "column",
    			gap: 10,
    			padding: "13px 15px",
    			border: "1px solid var(--dsw-alias-border-l2)",
    			borderRadius: 12,
    			background: "var(--dsw-alias-bg-module-platform)",
    			color: "var(--dsw-alias-label-primary)"
    		};
    		const overlayStyle = {
    			position: "fixed",
    			bottom: 16,
    			right: 20,
    			zIndex: 30,
    			width: "min(440px, calc(100vw - 40px))",
    			pointerEvents: "auto",
    			maxHeight: "calc(100vh - 32px)",
    			overflowY: "auto",
    			boxSizing: "border-box",
    			boxShadow: "0 8px 28px rgba(0, 0, 0, 0.16)"
    		};
    		const rowStyle = {
    			display: "flex",
    			alignItems: "center",
    			justifyContent: "space-between",
    			gap: 12,
    			flexWrap: "wrap"
    		};
    		const titleStyle = {
    			margin: 0,
    			fontSize: 14,
    			lineHeight: "20px",
    			fontWeight: 600
    		};
    		const bodyStyle = {
    			margin: 0,
    			color: "var(--dsw-alias-label-secondary)",
    			fontSize: 13,
    			lineHeight: "20px"
    		};
    		const sectionStyle = {
    			display: "flex",
    			flexDirection: "column",
    			gap: 6
    		};
    		const releaseRowStyle = {
    			display: "flex",
    			alignItems: "flex-start",
    			gap: 8,
    			padding: "7px 9px",
    			borderRadius: 7,
    			background: "var(--dsw-alias-bg-layer-2, rgba(0, 0, 0, 0.04))",
    			border: 0,
    			width: "100%",
    			boxSizing: "border-box",
    			color: "inherit",
    			font: "inherit",
    			fontSize: 13,
    			lineHeight: "19px",
    			textAlign: "left",
    			cursor: "pointer",
    			overflowWrap: "anywhere"
    		};
    		const buttonStyle = {
    			display: "inline-flex",
    			alignItems: "center",
    			justifyContent: "center",
    			boxSizing: "border-box",
    			minHeight: 32,
    			padding: "4px 11px",
    			border: "1px solid var(--dsw-alias-border-l2)",
    			borderRadius: 7,
    			background: "var(--dsw-alias-bg-layer-1)",
    			color: "var(--dsw-alias-label-primary)",
    			font: "inherit",
    			fontSize: 12,
    			lineHeight: "20px",
    			whiteSpace: "nowrap",
    			cursor: "pointer"
    		};
    		const primaryButtonStyle = {
    			...buttonStyle,
    			borderColor: "var(--dsw-alias-button-primary-fill)",
    			background: "var(--dsw-alias-button-primary-fill)",
    			color: "var(--dsw-alias-label-primary-foreground)"
    		};
    		const textButtonStyle = {
    			border: 0,
    			padding: 0,
    			background: "transparent",
    			color: "var(--dsw-alias-brand-primary)",
    			font: "inherit",
    			fontSize: 12,
    			lineHeight: "20px",
    			cursor: "pointer",
    			textDecoration: "underline",
    			textUnderlineOffset: 2
    		};
    		const promptRowStyle = {
    			display: "flex",
    			alignItems: "center",
    			gap: 8,
    			padding: "7px 8px 7px 10px",
    			borderRadius: 7,
    			background: "var(--dsw-alias-bg-layer-2, rgba(0, 0, 0, 0.06))"
    		};
    		const promptTextStyle = {
    			flex: "1 1 auto",
    			minWidth: 0,
    			margin: 0,
    			padding: 0,
    			background: "transparent",
    			color: "var(--dsw-alias-label-primary)",
    			fontSize: 12,
    			lineHeight: "19px",
    			whiteSpace: "pre-wrap",
    			overflowWrap: "anywhere"
    		};
    		const notesStyle = {
    			maxHeight: 220,
    			overflowY: "auto",
    			margin: "4px 0 0",
    			padding: "9px 10px",
    			borderRadius: 7,
    			background: "var(--dsw-alias-bg-layer-2, rgba(0, 0, 0, 0.06))",
    			color: "var(--dsw-alias-label-secondary)",
    			fontSize: 12,
    			lineHeight: "19px",
    			overflowWrap: "anywhere"
    		};
    		const notesListStyle = {
    			margin: "4px 0",
    			paddingLeft: 18
    		};
    		const notesHeadingStyle = {
    			margin: "0 0 4px",
    			fontSize: 12,
    			lineHeight: "19px",
    			fontWeight: 600,
    			color: "var(--dsw-alias-label-primary)"
    		};
    		async function copyAgentPrompt(prompt) {
    			try {
    				if (navigator.clipboard?.writeText === void 0) return false;
    				await navigator.clipboard.writeText(prompt);
    				return true;
    			} catch {
    				return false;
    			}
    		}
    		/** Only same-origin GitHub links may render as anchors; everything else is text. */
    		function safeReleaseUrl(value) {
    			try {
    				const url = new URL(value);
    				return url.protocol === "https:" && url.hostname === "github.com" ? url.href : void 0;
    			} catch {
    				return;
    			}
    		}
    		function renderInlineMarkdown(text, keyPrefix) {
    			const tokens = /(?:\*\*[^*]+\*\*|\[[^\]]+\]\(https:\/\/[^)\s]+\)|https:\/\/[^\s<]+)/gu;
    			const children = [];
    			let lastIndex = 0;
    			let match;
    			let tokenIndex = 0;
    			while ((match = tokens.exec(text)) !== null) {
    				if (match.index > lastIndex) children.push(text.slice(lastIndex, match.index));
    				const token = match[0];
    				const bold = /^\*\*([^*]+)\*\*$/u.exec(token);
    				const markdownLink = /^\[([^\]]+)\]\((https:\/\/[^)\s]+)\)$/u.exec(token);
    				const bareUrl = /^https:\/\/[^\s<]+$/u.test(token) ? token.replace(/[.,]$/u, "") : void 0;
    				if (bold !== null) children.push(/* @__PURE__ */ (0, react_jsx_runtime.jsx)("strong", { children: bold[1] ?? "" }, `${keyPrefix}-bold-${tokenIndex}`));
    				else if (markdownLink !== null) {
    					const label = markdownLink[1] ?? token;
    					const href = markdownLink[2] === void 0 ? void 0 : safeReleaseUrl(markdownLink[2]);
    					children.push(href === void 0 ? label : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("a", {
    						href,
    						target: "_blank",
    						rel: "noopener noreferrer",
    						children: label
    					}, `${keyPrefix}-link-${tokenIndex}`));
    				} else if (bareUrl !== void 0) {
    					const href = safeReleaseUrl(bareUrl);
    					children.push(href === void 0 ? token : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("a", {
    						href,
    						target: "_blank",
    						rel: "noopener noreferrer",
    						children: token
    					}, `${keyPrefix}-url-${tokenIndex}`));
    				} else children.push(token);
    				lastIndex = match.index + token.length;
    				tokenIndex += 1;
    			}
    			if (lastIndex < text.length) children.push(text.slice(lastIndex));
    			return children;
    		}
    		function renderReleaseNotes(markdown) {
    			const content = [];
    			let bullets = [];
    			const flushBullets = () => {
    				if (bullets.length === 0) return;
    				content.push(/* @__PURE__ */ (0, react_jsx_runtime.jsx)("ul", {
    					style: notesListStyle,
    					children: bullets
    				}, `list-${content.length}`));
    				bullets = [];
    			};
    			markdown.split("\n").forEach((line, index) => {
    				const trimmed = line.trim();
    				const bullet = /^[-*]\s+(.+)$/u.exec(trimmed);
    				const heading = /^#{1,6}\s+(.+)$/u.exec(trimmed);
    				if (bullet !== null) bullets.push(/* @__PURE__ */ (0, react_jsx_runtime.jsx)("li", { children: renderInlineMarkdown(bullet[1] ?? "", `item-${index}`) }, `item-${index}`));
    				else if (heading !== null) {
    					flushBullets();
    					content.push(/* @__PURE__ */ (0, react_jsx_runtime.jsx)("h4", {
    						style: notesHeadingStyle,
    						children: renderInlineMarkdown(heading[1] ?? "", `heading-${index}`)
    					}, `heading-${index}`));
    				} else if (trimmed !== "") {
    					flushBullets();
    					content.push(/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
    						style: {
    							...bodyStyle,
    							fontSize: 12,
    							lineHeight: "19px"
    						},
    						children: renderInlineMarkdown(trimmed, `paragraph-${index}`)
    					}, `paragraph-${index}`));
    				} else flushBullets();
    			});
    			flushBullets();
    			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
    				style: notesStyle,
    				children: content
    			});
    		}
    		/** One in-range release: a collapsed title row that opens its notes. */
    		function ReleaseRow({ release, t }) {
    			const [open, setOpen] = (0, react.useState)(false);
    			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
    				type: "button",
    				style: releaseRowStyle,
    				"aria-expanded": open,
    				onClick: () => {
    					setOpen(!open);
    				},
    				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
    					"aria-hidden": true,
    					children: open ? "▾" : "▸"
    				}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
    					style: {
    						flex: "1 1 auto",
    						minWidth: 0
    					},
    					children: release.name ?? `v${release.version}`
    				})]
    			}), open ? release.notes === void 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
    				style: {
    					...bodyStyle,
    					fontSize: 12,
    					padding: "4px 9px 0",
    					margin: 0
    				},
    				children: t("releaseNotesUnavailable")
    			}) : renderReleaseNotes(release.notes) : null] });
    		}
    		/** Bottom-right reminder registered in the shell.overlay list seat. */
    		function WorkBuddyUpdateOverlay({ t = DEFAULT_T, updater }) {
    			if (updater === void 0) return null;
    			const snapshot = (0, react.useSyncExternalStore)(updater.subscribe, updater.getSnapshot, updater.getSnapshot);
    			const latestVersion = snapshot.latestVersion;
    			const [copied, setCopied] = (0, react.useState)(false);
    			const [copyFailed, setCopyFailed] = (0, react.useState)(false);
    			const [recheckRequested, setRecheckRequested] = (0, react.useState)(false);
    			const noticeKey = latestVersion === void 0 ? void 0 : `${snapshot.currentVersion}:${latestVersion}`;
    			if (!(recheckRequested && (snapshot.status === "checking" || snapshot.status === "unavailable")) && (snapshot.status !== "update-available" || noticeKey === void 0 || snapshot.dismissedNotice === noticeKey)) return null;
    			const available = snapshot.status === "update-available";
    			const releases = snapshot.releases ?? [];
    			const agentPrompt = t("agentUpgradePrompt", { repository: WORKBUDDY_REPOSITORY_URL });
    			const copy = async () => {
    				setCopyFailed(false);
    				const ok = await copyAgentPrompt(agentPrompt);
    				setCopied(ok);
    				setCopyFailed(!ok);
    			};
    			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
    				style: {
    					...panelStyle,
    					...overlayStyle
    				},
    				role: "status",
    				"aria-label": t("updateNoticeLabel"),
    				children: [
    					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
    						style: rowStyle,
    						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("strong", {
    							style: titleStyle,
    							children: available ? t("newVersionAvailable", { version: latestVersion }) : t("updateNoticeLabel")
    						}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
    							type: "button",
    							style: buttonStyle,
    							"aria-label": t("dismissUpdate"),
    							onClick: () => {
    								setRecheckRequested(false);
    								if (noticeKey !== void 0) updater.dismiss(noticeKey);
    							},
    							children: t("dismissUpdate")
    						})]
    					}),
    					available ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("p", {
    						style: bodyStyle,
    						children: [t("versionSummary", {
    							current: snapshot.currentVersion,
    							latest: latestVersion
    						}), snapshot.versionsBehind === void 0 ? ` · ${t("versionsBehindUnknown")}` : ` · ${t("versionsBehind", { count: snapshot.versionsBehind })}`]
    					}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
    						style: sectionStyle,
    						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("strong", {
    							style: titleStyle,
    							children: t("releasesHeading")
    						}), releases.length === 0 ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
    							style: bodyStyle,
    							children: t("releaseListUnavailable")
    						}) : releases.map((release) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)(ReleaseRow, {
    							release,
    							t
    						}, release.version))]
    					})] }) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
    						style: bodyStyle,
    						children: t("updateCheckUnavailable")
    					}),
    					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
    						style: sectionStyle,
    						children: [
    							/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
    								style: promptRowStyle,
    								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("code", {
    									style: promptTextStyle,
    									children: agentPrompt
    								}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
    									type: "button",
    									style: buttonStyle,
    									onClick: () => {
    										copy();
    									},
    									children: copied ? t("agentPromptCopied") : t("copyForAgent")
    								})]
    							}),
    							copyFailed ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
    								style: {
    									...bodyStyle,
    									fontSize: 12,
    									margin: 0
    								},
    								children: t("agentPromptCopyFailed")
    							}) : null,
    							/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
    								style: rowStyle,
    								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
    									type: "button",
    									style: primaryButtonStyle,
    									disabled: !available,
    									onClick: () => {
    										setRecheckRequested(true);
    										updater.refresh(true);
    									},
    									children: snapshot.status === "checking" ? t("checkingForUpdates") : t("recheckAfterUpgrade")
    								}), snapshot.releaseUrl === void 0 ? null : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("a", {
    									href: snapshot.releaseUrl,
    									target: "_blank",
    									rel: "noopener noreferrer",
    									style: textButtonStyle,
    									children: t("openReleasePage")
    								})]
    							}),
    							recheckRequested && snapshot.status === "update-available" ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
    								style: {
    									...bodyStyle,
    									fontSize: 12,
    									margin: 0
    								},
    								children: t("upgradeStillAvailable", { version: snapshot.currentVersion })
    							}) : null
    						]
    					})
    				]
    			});
    		}
    		//#endregion
    		//#region src/client/update-store.ts
    		/**
    		* Browser-owned cache and observable state for the update reminder.
    		*
    		* One reminder for the whole bundle — the check compares this npm package's
    		* own version, so both provider cards share it. The cache is localStorage
    		* with a 7-day TTL and the current version embedded, so an upgrade
    		* invalidates it by itself. `unavailable` answers are never cached: the next
    		* mount retries, and one in-page retry is scheduled after five minutes while
    		* the page stays open.
    		*/
    		const WORKBUDDY_UPDATE_CACHE_KEY = "dsh-workbuddy-switcher:update-check";
    		const WORKBUDDY_UPDATE_DISMISSED_KEY = "dsh-workbuddy-switcher:update-dismissed";
    		/** Retry transient update-check failures while the page remains open. */
    		const WORKBUDDY_UPDATE_RECHECK_MS = 3e5;
    		/** The reminder's own fetch deadline, independent of the host's upstream one. */
    		const ROUTE_TIMEOUT_MS = 3e4;
    		function storage() {
    			try {
    				return typeof localStorage === "undefined" ? void 0 : localStorage;
    			} catch {
    				return;
    			}
    		}
    		function resultSnapshot(result, dismissedNotice) {
    			return {
    				status: result.status,
    				currentVersion: result.currentVersion,
    				...result.status === "up-to-date" || result.status === "update-available" ? { latestVersion: result.latestVersion } : {},
    				...result.status === "update-available" ? {
    					releaseUrl: result.releaseUrl,
    					releases: result.releases,
    					...result.versionsBehind === void 0 ? {} : { versionsBehind: result.versionsBehind }
    				} : {},
    				...dismissedNotice === void 0 ? {} : { dismissedNotice }
    			};
    		}
    		/** Observable browser state behind the bottom-right reminder. */
    		var WorkBuddyUpdateStore = class {
    			currentVersion;
    			snapshot;
    			listeners = /* @__PURE__ */ new Set();
    			request;
    			disposed = false;
    			recheckTimer;
    			constructor(currentVersion) {
    				this.currentVersion = currentVersion;
    				this.snapshot = {
    					status: "idle",
    					currentVersion
    				};
    			}
    			getSnapshot = () => this.snapshot;
    			subscribe = (listener) => {
    				this.listeners.add(listener);
    				return () => {
    					this.listeners.delete(listener);
    				};
    			};
    			setSnapshot(next) {
    				if (this.disposed) return;
    				this.snapshot = next;
    				for (const listener of this.listeners) listener();
    			}
    			dismissedNotice() {
    				try {
    					const value = storage()?.getItem(WORKBUDDY_UPDATE_DISMISSED_KEY);
    					return value === null || value === "" ? void 0 : value;
    				} catch {
    					return;
    				}
    			}
    			readCached() {
    				try {
    					const raw = storage()?.getItem(WORKBUDDY_UPDATE_CACHE_KEY);
    					if (raw === null || raw === void 0) return void 0;
    					const cached = JSON.parse(raw);
    					if (!Number.isSafeInteger(cached.checkedAt) || cached.checkedAt > Date.now() || Date.now() - cached.checkedAt > 6048e5) return void 0;
    					const result = parseWorkBuddyUpdateResult(cached.result);
    					if (result === void 0 || result.status === "unavailable") return void 0;
    					return {
    						result,
    						checkedAt: cached.checkedAt
    					};
    				} catch {
    					return;
    				}
    			}
    			writeCached(result, checkedAt) {
    				try {
    					if (result.status === "unavailable") storage()?.removeItem(WORKBUDDY_UPDATE_CACHE_KEY);
    					else storage()?.setItem(WORKBUDDY_UPDATE_CACHE_KEY, JSON.stringify({
    						checkedAt,
    						result
    					}));
    				} catch {}
    			}
    			acceptResult(result) {
    				if (this.disposed) return;
    				const checkedAt = Date.now();
    				this.writeCached(result, checkedAt);
    				const next = resultSnapshot(result, this.dismissedNotice());
    				if (result.status === "unavailable" && this.snapshot.latestVersion !== void 0) next.latestVersion = this.snapshot.latestVersion;
    				this.setSnapshot({
    					...next,
    					checkedAt
    				});
    				if (result.status === "unavailable") this.recheckTimer = setTimeout(() => {
    					this.refresh(true);
    				}, WORKBUDDY_UPDATE_RECHECK_MS);
    			}
    			/** Reuse a result for a week; force bypasses the cache. */
    			async refresh(force = false) {
    				if (this.disposed || this.request !== void 0) return;
    				clearTimeout(this.recheckTimer);
    				this.recheckTimer = void 0;
    				const controller = new AbortController();
    				this.request = controller;
    				const timer = setTimeout(() => {
    					controller.abort(/* @__PURE__ */ new Error("update route timed out"));
    				}, ROUTE_TIMEOUT_MS);
    				this.setSnapshot({
    					status: "checking",
    					currentVersion: this.currentVersion,
    					...this.snapshot.latestVersion === void 0 ? {} : { latestVersion: this.snapshot.latestVersion },
    					...this.snapshot.dismissedNotice === void 0 ? {} : { dismissedNotice: this.snapshot.dismissedNotice }
    				});
    				try {
    					if (!force) {
    						const cached = this.readCached();
    						if (cached !== void 0 && cached.result.currentVersion === this.currentVersion) {
    							this.setSnapshot({
    								...resultSnapshot(cached.result, this.dismissedNotice()),
    								checkedAt: cached.checkedAt
    							});
    							return;
    						}
    					}
    					const response = await fetch(WORKBUDDY_UPDATE_PATH, {
    						method: "GET",
    						headers: { accept: "application/json" },
    						credentials: "same-origin",
    						signal: controller.signal
    					});
    					const value = await response.json().catch(() => void 0);
    					const result = response.ok ? parseWorkBuddyUpdateResult(value) : void 0;
    					this.acceptResult(result ?? {
    						status: "unavailable",
    						currentVersion: this.currentVersion,
    						reason: "registry-unavailable"
    					});
    				} catch {
    					if (!this.disposed) this.acceptResult({
    						status: "unavailable",
    						currentVersion: this.currentVersion,
    						reason: "registry-unavailable"
    					});
    				} finally {
    					clearTimeout(timer);
    					if (this.request === controller) this.request = void 0;
    				}
    			}
    			dismiss(notice) {
    				try {
    					storage()?.setItem(WORKBUDDY_UPDATE_DISMISSED_KEY, notice);
    				} catch {}
    				this.setSnapshot({
    					...this.snapshot,
    					dismissedNotice: notice
    				});
    			}
    			dispose() {
    				this.disposed = true;
    				clearTimeout(this.recheckTimer);
    				this.request?.abort();
    				this.request = void 0;
    				this.listeners.clear();
    			}
    		};
    		//#endregion
    		//#region src/version.ts
    		const WORKBUDDY_CONNECT_VERSION = "0.7.8";
    		//#endregion
    		//#region src/client/WorkBuddyConfigPage.tsx
    		/**
    		* The cards' list; the page supplies no other chrome. A semantic `<ul>` —
    		* each card below is an `<li>` — with the user-agent list defaults cleared so
    		* only the column/gap rhythm remains, keeping the layout identical to the
    		* flex column it replaced while giving the page real list semantics.
    		*/
    		const pageStyle = {
    			display: "flex",
    			flexDirection: "column",
    			gap: 12,
    			listStyle: "none",
    			margin: 0,
    			padding: 0
    		};
    		/**
    		* Render the bundle's configuration: one status card per WorkBuddy variant.
    		*
    		* Both variants share one page. DSH 0.1.6 replaced the settings section's
    		* keyed `settings.plugin.item` slot — dispatched once per served settings
    		* namespace, which is why the two variants used to be two cards — with the
    		* Plugins page's `plugins.bundle.config`, keyed by the bundle's package name.
    		* A bundle therefore carries exactly one configuration entry, so the cards are
    		* stacked here instead of being dispatched separately. (The 0.1.5 settings tab
    		* and its two dispatched cards still exist on 0.1.5 hosts; this page only
    		* mounts where the Plugins page declares its slot.)
    		*/
    		function WorkBuddyConfigPage({ view, t }) {
    			if (view === "summary") return t("intro");
    			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("ul", {
    				style: pageStyle,
    				children: CARD_VARIANTS.map((variant) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)(WorkBuddyPluginCard, {
    					t,
    					variant
    				}, variant.id))
    			});
    		}
    		//#endregion
    		//#region src/client/locales.ts
    		/** Plugin-card copy registered under the settings.workbuddy locale namespace. */
    		const en = {
    			title: "DSH WorkBuddy Switcher (China)",
    			intro: "Use the models in the WorkBuddy desktop app (China edition) directly in DSH — zero configuration, ready out of the box.",
    			titleAI: "DSH WorkBuddy AI Switcher (International)",
    			introAI: "Use the models in the WorkBuddy AI international desktop app directly in DSH — zero configuration, ready out of the box.",
    			expand: "Expand",
    			collapse: "Collapse",
    			loading: "Loading account…",
    			signedOut: "Not signed in",
    			signedOutHint: "Sign in once in the WorkBuddy desktop app (China edition); this plugin follows that sign-in automatically.",
    			signedOutHintAI: "Sign in once in the WorkBuddy AI desktop app; this plugin follows that sign-in automatically.",
    			signedInAs: "Signed in as {nickname}",
    			accessTokenExpires: "Access token expires {time} (refresh is automatic)",
    			creditsHeading: "Remaining credit",
    			tabStatus: "Status",
    			tabContext: "Context window",
    			tabDetails: "Credit details",
    			creditsDetailHeading: "By package",
    			creditsTotal: "Total: {total}",
    			creditsTotalUnlimited: "Total: Unlimited",
    			unlimitedQuota: "Unlimited",
    			composerCredit: "{prefix}{total} credits",
    			composerCreditRefresh: "Refresh credit balance",
    			packageEnterprise: "Enterprise quota",
    			cycleResetAt: "Resets {time}",
    			expiryWarningSoon: "{total} credit expires within 24 hours ({packages} packages)",
    			expiryWarningWeek: "{total} credit expires within 7 days ({packages} packages)",
    			expiryExpiresAt: "Earliest: {time}",
    			percentRemaining: "{percent}% remaining",
    			percentUnknown: "Remaining share unknown",
    			exactRemaining: "{remain} / {size} remaining",
    			creditPackageUnknownSize: "{remain} remaining",
    			creditsError: "Credit unavailable: {message}",
    			refresh: "Refresh",
    			refreshing: "Refreshing…",
    			refreshModels: "Refresh model list",
    			refreshingModels: "Refreshing models…",
    			catalogLive: "Model list updated {time}",
    			catalogSaved: "Showing the saved model list from {time}",
    			catalogFallback: "Showing the built-in model list (not yet updated from WorkBuddy)",
    			catalogError: "Last update failed: {message}",
    			catalogAppVersion: "App version {version}",
    			requestFailed: "Request failed",
    			statusRefreshFailed: "Refresh failed: {message} — showing the last known state",
    			statusResponseInvalid: "WorkBuddy returned an unreadable status reply",
    			accountHeading: "Account",
    			modelsHeading: "Model offers",
    			contextHeading: "Context window",
    			contextUpTo: "up to {size}",
    			contextDefault: "default {size}",
    			contextUnknown: "no declared context window",
    			useMaximumContextWindow: "Use the largest declared context window",
    			useMaximumContextWindowHint: "Applies to WorkBuddy AI models that offer a larger window.",
    			visibilityIntro: "Uncheck a model to hide it from the model picker. Saved per signed-in account; chats already using a hidden model keep working.",
    			visibilityStaleAccount: "The signed-in account changed — this change was not saved.",
    			freeModel: "Free",
    			badgeLimitedFree: "Limited-time free",
    			badgeNightDiscount: "Night discount",
    			badgeFreeNow: "Free now",
    			badgeExclusiveFree: "Exclusive free",
    			badgeNightFree: "Free at night",
    			rate: "{rate} credits per message",
    			rateUnknown: "Price unavailable — refresh to update",
    			probeLabel: "Reasoning levels",
    			probeTooltipIdle: "Detect the reasoning levels {model} accepts",
    			probeTooltipVerified: "Accepted levels: {levels} · click to detect again",
    			probeTooltipNotValidating: "This model accepts any effort value, so the probe cannot tell the levels apart · click to re-probe",
    			probeTooltipRetry: "Detection did not complete · click to retry",
    			probeBubbleBody: "Send test requests to confirm the available reasoning levels. May consume a small amount of credit.",
    			probeConfirmAction: "Confirm",
    			probeNoteVerified: "Detected: {levels}",
    			probeNoteNotValidating: "Could not probe the levels: the upstream does not validate the effort parameter — that is not the same as no level being supported",
    			probeNoteUnknown: "Detection did not complete",
    			probeNoteDismiss: "Got it",
    			probeHeading: "Reasoning effort detection",
    			probeResultNoLevels: "No tested levels were accepted.",
    			probeIntro: "Some models reason but declare no selectable effort levels. Detecting which levels a model accepts sends a few real requests that may consume credit.",
    			probeConsentHint: "Each detection sends test requests to one model to confirm its available reasoning levels, and may consume a small amount of credit.",
    			probeStart: "Detect",
    			probeRedetect: "Detect again",
    			probeRunning: "Detecting {model}…",
    			probeRunningGeneric: "Detecting…",
    			probeClear: "Clear detected results",
    			probeCandidates: "Detectable models: {count}",
    			probeConfirmBody: "Send test requests to {model} to confirm its available reasoning levels. May consume a small amount of credit.",
    			cancel: "Cancel",
    			probeResultVerified: "Verified levels: {levels}",
    			probeResultNotValidating: "Upstream ignores the effort parameter",
    			probeDeclaredSuffix: " (catalogue declares {levels})",
    			probeResultUnknown: "Detection did not complete",
    			probeResultAt: "Detected {time}",
    			probeResultEmpty: "No detectable models right now.",
    			probeFailed: "Detection failed: {message}",
    			assistantHeading: "Let an Agent sort this out",
    			assistantIntro: "Send the request below to your Agent; it will check the app location and the launch configuration for you.",
    			assistantCopy: "Copy for Agent",
    			assistantCopied: "Copied",
    			assistantCopyFailed: "Copy failed — select the text above and copy it manually",
    			assistantAfter: "When your Agent is done, come back and check again. If the DSH launch environment was changed, restart DSH first as instructed.",
    			assistantRecheck: "Done — check again",
    			assistantRechecking: "Checking…",
    			assistantPrompt: "DSH's dsh-workbuddy-switcher cannot use my {appName}: {failureSummary}. Please check the actual installation location and any existing path configuration, help the plugin use it correctly, and verify recovery. If the DSH launch environment must be changed or DSH restarted, give me clear steps; do not only set an environment variable temporarily in the current shell.",
    			assistNotFound: "no usable decryption program was found",
    			assistAmbiguous: "more than one WorkBuddy copy was found and none could be chosen safely",
    			assistIncomplete: "the automatic search could not be completed",
    			assistPathInvalid: "the configured program path is not usable",
    			assistUnavailableCN: "no decryption program is configured for this platform",
    			assistUnavailableAI: "no decryption program is configured for WorkBuddy AI",
    			updateNoticeLabel: "DSH WorkBuddy Switcher update",
    			newVersionAvailable: "New version available: {version}",
    			versionSummary: "Current {current} · Latest {latest}",
    			versionsBehind: "{count} release(s) behind",
    			versionsBehindUnknown: "release gap unavailable",
    			releasesHeading: "What changed",
    			releaseListUnavailable: "The per-release summary is unavailable right now; see the release page for details.",
    			releaseNotesUnavailable: "Release notes for this version are unavailable.",
    			copyForAgent: "Copy for agent",
    			agentPromptCopied: "Copied",
    			agentPromptCopyFailed: "Copy failed — select and copy the prompt manually.",
    			recheckAfterUpgrade: "Re-check after upgrading",
    			upgradeStillAvailable: "Upgrade not detected yet (still {version}). After upgrading, fully quit and restart DSH, then check again.",
    			dismissUpdate: "Don't remind me again",
    			openReleasePage: "Open release page",
    			checkingForUpdates: "Checking…",
    			updateCheckUnavailable: "Update information is unavailable right now. Check again later.",
    			agentUpgradePrompt: "Please open {repository}, check its latest version, and install or update the plugin \"dsh-workbuddy-switcher\" in my current DSH profile following the project README (the install command differs by profile). After upgrading, fully quit and restart DSH."
    		};
    		const zh = {
    			title: "DSH WorkBuddy Switcher（国内版）",
    			intro: "在 DSH 中直接使用 WorkBuddy 国内版桌面 App 包含的模型，开箱即用，无需额外配置。",
    			titleAI: "DSH WorkBuddy AI Switcher（国际版）",
    			introAI: "在 DSH 中直接使用 WorkBuddy AI 国际版桌面 App 包含的模型，开箱即用，无需额外配置。",
    			expand: "展开",
    			collapse: "收起",
    			loading: "正在读取账号…",
    			signedOut: "未登录",
    			signedOutHint: "在 WorkBuddy 国内版桌面 App 里登录一次即可，插件会自动跟随当前登录的账号。",
    			signedOutHintAI: "在 WorkBuddy AI 国际版桌面 App 里登录一次即可，插件会自动跟随当前登录的账号。",
    			signedInAs: "已登录：{nickname}",
    			accessTokenExpires: "访问令牌 {time} 过期（自动续期）",
    			creditsHeading: "剩余积分",
    			tabStatus: "状态",
    			tabContext: "上下文窗口",
    			tabDetails: "积分详情",
    			creditsDetailHeading: "按套餐",
    			creditsTotal: "合计：{total}",
    			creditsTotalUnlimited: "合计：不限额",
    			unlimitedQuota: "不限额",
    			composerCredit: "{prefix}{total}（积分）",
    			composerCreditRefresh: "刷新积分",
    			packageEnterprise: "企业额度",
    			cycleResetAt: "重置时间：{time}",
    			expiryWarningSoon: "有 {total} 积分将在 24 小时内过期（{packages} 个套餐）",
    			expiryWarningWeek: "有 {total} 积分将在 7 天内过期（{packages} 个套餐）",
    			expiryExpiresAt: "最早到期：{time}",
    			percentRemaining: "剩余 {percent}%",
    			percentUnknown: "剩余占比未知",
    			exactRemaining: "剩余 {remain} / {size}",
    			creditPackageUnknownSize: "剩余 {remain}",
    			creditsError: "积分查询失败：{message}",
    			refresh: "刷新",
    			refreshing: "正在刷新…",
    			refreshModels: "刷新模型列表",
    			refreshingModels: "正在刷新模型…",
    			catalogLive: "模型列表更新于 {time}",
    			catalogSaved: "当前显示已保存的模型列表，更新于 {time}",
    			catalogFallback: "当前显示内置模型列表（尚未从 WorkBuddy 更新）",
    			catalogError: "上次更新失败：{message}",
    			catalogAppVersion: "App 版本 {version}",
    			requestFailed: "请求失败",
    			statusRefreshFailed: "刷新失败：{message} — 当前显示的是上次成功获取的状态",
    			statusResponseInvalid: "WorkBuddy 返回的状态数据无法识别",
    			accountHeading: "账号",
    			modelsHeading: "模型优惠",
    			contextHeading: "上下文窗口",
    			contextUpTo: "最高 {size}",
    			contextDefault: "默认 {size}",
    			contextUnknown: "未声明上下文窗口",
    			useMaximumContextWindow: "使用上游声明的最大上下文窗口",
    			useMaximumContextWindowHint: "仅作用于 WorkBuddy AI 中声明了更大窗口的模型。",
    			visibilityIntro: "取消勾选即可在模型选择器中隐藏该模型；按当前登录账号分别保存，已在用该模型的会话不受影响。",
    			visibilityStaleAccount: "登录账号已切换——本次修改未保存。",
    			freeModel: "免费",
    			badgeLimitedFree: "限时免费",
    			badgeNightDiscount: "夜间折扣",
    			badgeFreeNow: "限时免费",
    			badgeExclusiveFree: "独家限免",
    			badgeNightFree: "夜间免费",
    			rate: "{rate} 积分/次",
    			rateUnknown: "价格未知 — 刷新后更新",
    			probeLabel: "推理等级",
    			probeTooltipIdle: "检测 {model} 可用的推理档位",
    			probeTooltipVerified: "已接受：{levels} · 点击可重新检测",
    			probeTooltipNotValidating: "该模型接受任意档位参数，探测无法区分可用档位 · 点击可重新检测",
    			probeTooltipRetry: "检测未完成 · 点击重试",
    			probeBubbleBody: "发送探测请求以确认可用推理档位。可能消耗少量积分。",
    			probeConfirmAction: "确认检测",
    			probeNoteVerified: "已检测：{levels}",
    			probeNoteNotValidating: "无法探测档位：上游不校验该参数 —— 这不等于该档位不被支持",
    			probeNoteUnknown: "检测未完成",
    			probeNoteDismiss: "知道了",
    			probeHeading: "推理档位检测",
    			probeResultNoLevels: "本次测试的档位均未被接受。",
    			probeIntro: "部分模型具备思考能力，但没有声明可选档位。检测会发送少量真实请求，可能消耗积分。",
    			probeConsentHint: "每次检测会向该模型发送探测请求，以确认可用推理档位，可能消耗少量积分。",
    			probeStart: "开始检测",
    			probeRedetect: "重新检测",
    			probeRunning: "正在检测 {model}…",
    			probeRunningGeneric: "正在检测…",
    			probeClear: "清除已探测结果",
    			probeCandidates: "可检测模型：{count} 个",
    			probeConfirmBody: "向 {model} 发送探测请求，以确认可用推理档位。可能消耗少量积分。",
    			cancel: "取消",
    			probeResultVerified: "已验证接受的档位：{levels}",
    			probeResultNotValidating: "上游不校验档位参数",
    			probeDeclaredSuffix: "（目录声明 {levels}）",
    			probeResultUnknown: "检测未完成",
    			probeResultAt: "检测于 {time}",
    			probeResultEmpty: "当前没有可检测的模型。",
    			probeFailed: "检测失败：{message}",
    			assistantHeading: "让 Agent 帮你处理",
    			assistantIntro: "把下面这段请求发给你的 Agent，它会协助检查应用位置和启动配置。",
    			assistantCopy: "复制给 Agent",
    			assistantCopied: "已复制",
    			assistantCopyFailed: "复制失败，请手动选择上方文字复制",
    			assistantAfter: "Agent 处理完成后，回到这里重新检查；如果修改了 DSH 的启动环境，请先按指引重启 DSH。",
    			assistantRecheck: "已处理，重新检查",
    			assistantRechecking: "正在检查…",
    			assistantPrompt: "DSH 的 dsh-workbuddy-switcher 无法使用我的 {appName}：{failureSummary}。请帮我检查实际安装位置和已有路径配置，让插件能正确使用它，并验证恢复结果；如果需要修改 DSH 的启动环境或重启，请给我明确的操作步骤，不要只在当前 shell 临时设置环境变量。",
    			assistNotFound: "没有找到可用的解密程序",
    			assistAmbiguous: "找到了多个 WorkBuddy 副本，无法安全自动选择",
    			assistIncomplete: "自动定位未能完成",
    			assistPathInvalid: "指定的程序路径不可用",
    			assistUnavailableCN: "当前平台尚未配置解密程序",
    			assistUnavailableAI: "尚未配置 WorkBuddy AI 的解密程序",
    			updateNoticeLabel: "DSH WorkBuddy Switcher 更新",
    			newVersionAvailable: "发现新版本：{version}",
    			versionSummary: "当前 {current} · 最新 {latest}",
    			versionsBehind: "落后 {count} 个版本",
    			versionsBehindUnknown: "版本差距暂时不可知",
    			releasesHeading: "更新内容",
    			releaseListUnavailable: "各版本的更新说明暂时不可用，请到 Release 页面查看。",
    			releaseNotesUnavailable: "该版本的发布说明不可用。",
    			copyForAgent: "复制给 Agent",
    			agentPromptCopied: "已复制",
    			agentPromptCopyFailed: "复制失败，请手动选中复制。",
    			recheckAfterUpgrade: "升级完成后，重新检查",
    			upgradeStillAvailable: "暂未检测到升级（仍是 {version}）。升级后请完全退出并重启 DSH 再检查。",
    			dismissUpdate: "不再提醒",
    			openReleasePage: "打开 Release 页面",
    			checkingForUpdates: "检查中…",
    			updateCheckUnavailable: "暂时无法获取更新信息，请稍后再试。",
    			agentUpgradePrompt: "请打开 {repository}，查看最新版本，并按项目 README 把插件 dsh-workbuddy-switcher 安装或更新到我当前使用的 DSH profile（不同 profile 的安装命令不同）。升级完成后请完全退出并重启 DSH。"
    		};
    		//#endregion
    		//#region src/client/index.tsx
    		/** Stable browser-plugin name. */
    		const name = "dsh-workbuddy-switcher-bridge-client";
    		/**
    		* The bundle's package name, which is also this half's configuration key.
    		*
    		* The Plugins page dispatches `plugins.bundle.config` by the bundle's package
    		* name, so the key has to spell exactly what the profile installs.
    		*/
    		const BUNDLE_NAME = "dsh-workbuddy-switcher";
    		/**
    		* Client services required by this browser half.
    		*
    		* DSH 0.1.2 removed `@deepseek-ai/dsh-client-runtime` (the package that used to
    		* hold the browser `ClientContext` alias and the `slots` service), so the
    		* services come from narrower packages: the `slots` registry lives in
    		* `@deepseek-ai/dsh-client-ui-renderer` and `locale` in
    		* `@deepseek-ai/dsh-client-locale`. Neither slot owner is named here on
    		* purpose: `settings.plugin.item`'s declarer (`…-ui-settings-plugins`) is
    		* absent from 0.1.6+ hosts and `plugins.bundle.config`'s declarer
    		* (`…-ui-plugin-manager`) is absent from 0.1.5 hosts, and the seam choice is
    		* made by slot-declaration lifetime, not by activation order — `ctx.slots.inject`
    		* fires whenever the declaring package commits the slot, before or after this
    		* fiber starts.
    		*/
    		const inject = [
    			"slots",
    			"locale",
    			"remote",
    			"remote.session"
    		];
    		/** Prefix every guarded client contribution's degradation logs with this. */
    		const CLIENT_CONTRIBUTION_FAILED = "[dsh-workbuddy-switcher] client contribution failed to load (host provider unaffected):";
    		/** Disposer handed back when a deferred registration degraded: nothing to undo. */
    		const NOOP_DISPOSER = () => {};
    		/**
    		* Run ONE browser-side contribution, degrading its failure to a `console.error`
    		* instead of throwing into the DSH loader. Returns the contribution's own
    		* value on success, or `undefined` when it degraded — the deferred slot
    		* callbacks below substitute `NOOP_DISPOSER` for that, because the slot
    		* runtime always expects a disposer back.
    		*
    		* Every contribution is guarded at BOTH boundaries where it can throw:
    		*
    		* 1. the eager `ctx.slots.inject(...)` / `ctx.inject(...)` call itself, which
    		*    runs synchronously inside `apply()` — e.g. a slot-API shape break such as
    		*    the rc.6→rc.7 `id`→`key` rename;
    		* 2. the deferred callback, which the slot runtime invokes later — when the
    		*    owner commits the slot's declaration, or when the injected services
    		*    arrive — long after `apply()` has returned, where no enclosing try/catch
    		*    could still catch it.
    		*
    		* The pair is what makes the contributions independent: a failure in one
    		* settings seam, or in the probe control, leaves every other registration
    		* intact. Guards are for THIS browser half only; the host half reports its own
    		* errors through `ctx.logger`.
    		*/
    		function guardClientContribution(label, fn) {
    			try {
    				return fn();
    			} catch (error) {
    				console.error(`${CLIENT_CONTRIBUTION_FAILED} ${label}`, error);
    				return;
    			}
    		}
    		/**
    		* Register the card copy and both settings-surface seams, one guarded
    		* contribution at a time.
    		*
    		* A DSH slot-API breaking change degrades to a `console.error` per
    		* contribution instead of throwing into the DSH loader and raising the red
    		* "Failed to load plugins" banner; because each contribution carries its own
    		* guard, one failing registration never takes the others with it (the old
    		* settings cards survive a broken Plugins-page seam, and the probe control
    		* survives either). The host provider keeps working throughout: the
    		* `workbuddy` model channel is unaffected, and `dsh-workbuddy-switcher status`
    		* reports host health via the heartbeat file.
    		*
    		* The tests import this function directly (`tests/client-fallback.spec.ts`),
    		* so its isolation semantics are pinned against the real entry — keep any
    		* change to the guarded structure in sync with that spec.
    		*/
    		function apply(ctx) {
    			const namespace = "settings.workbuddy";
    			guardClientContribution("settings copy", () => {
    				ctx.effect(() => ctx.locale.register(namespace, {
    					zh,
    					en
    				}), "dsh-workbuddy-switcher: settings copy");
    			});
    			const t = ctx.locale.bind(namespace);
    			const updater = new WorkBuddyUpdateStore(WORKBUDDY_CONNECT_VERSION);
    			guardClientContribution("update reminder lifecycle", () => {
    				ctx.effect(() => {
    					updater.refresh();
    					return () => {
    						updater.dispose();
    					};
    				}, "dsh-workbuddy-switcher: update checker");
    			});
    			guardClientContribution("update reminder overlay", () => {
    				ctx.slots.inject("shell.overlay", () => guardClientContribution("update reminder overlay", () => ctx.slots.register({
    					name: "shell.overlay",
    					id: "workbuddy-update",
    					order: 40,
    					locale: namespace,
    					inject: () => ({
    						t,
    						updater
    					})
    				}, WorkBuddyUpdateOverlay)) ?? NOOP_DISPOSER);
    			});
    			for (const [index, variant] of CARD_VARIANTS.entries()) {
    				const label = `settings.plugin.item card "${variant.id}"`;
    				guardClientContribution(label, () => {
    					ctx.slots.inject("settings.plugin.item", () => guardClientContribution(label, () => ctx.slots.register({
    						name: "settings.plugin.item",
    						key: variant.id,
    						priority: 30 - index,
    						inject: () => ({
    							t,
    							variant
    						})
    					}, WorkBuddyPluginCard)) ?? NOOP_DISPOSER);
    				});
    			}
    			guardClientContribution("plugins.bundle.config page", () => {
    				ctx.slots.inject("plugins.bundle.config", () => guardClientContribution("plugins.bundle.config page", () => ctx.slots.register({
    					name: "plugins.bundle.config",
    					key: "dsh-workbuddy-switcher",
    					locale: namespace
    				}, WorkBuddyConfigPage)) ?? NOOP_DISPOSER);
    			});
    			guardClientContribution("conversation probe control", () => {
    				ctx.inject(["modelDirectories"], (scope) => {
    					guardClientContribution("conversation probe control", () => {
    						scope.slots.inject("conversation.input.right", () => guardClientContribution("conversation probe control", () => scope.slots.register({
    							name: "conversation.input.right",
    							id: "workbuddy-probe",
    							order: 10,
    							inject: (sessionId) => ({
    								directory: scope.modelDirectories.directoryFor(sessionId).store,
    								t
    							})
    						}, WorkBuddyProbeControl)) ?? NOOP_DISPOSER);
    					});
    				});
    			});
    		}
    		//#endregion
    		exports.BUNDLE_NAME = BUNDLE_NAME;
    		exports.apply = apply;
    		exports.inject = inject;
    		exports.name = name;
    		return module.exports;
    	}
    });

  } catch (error) {
    // One half failing must not take the other down: the switcher UI is still
    // worth mounting without the vendor's settings card.
    if (typeof console !== "undefined" && console.error) {
      console.error("dsh-workbuddy-switcher: bundled WorkBuddy UI failed to register", error);
    }
  } finally {
    loader.load = originalLoad;
  }
})();

(function registerWorkBuddySwitcherClient() {
  /**
   * Register this plugin's client module.
   *
   * The loader rejects a duplicate id by throwing, and a throw here would abort the
   * whole combo script. That is not hypothetical: upgrading in place can reach a
   * page whose factory map still holds this id from the previous generation, and
   * the host then reports the *other* half's failure as a registration error.
   *
   * Skipping the second registration is the honest behaviour — the id is already
   * present, which is exactly the state the loader wanted — and it keeps an
   * unrelated registration in the same script from being torn down.
   */
  const LOADER_REGISTRATION = {
    id: 'dsh-workbuddy-switcher',
    factory: (require) => {
      var module = { exports: {} };
      var exports = module.exports;
      Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' });

      const react = require('react');
      const jsxRuntime = require('react/jsx-runtime');
      const { jsx, jsxs } = jsxRuntime;

      /**
       * The bundled bridge's client module, if the shipped bundle was assembled.
       *
       * `scripts/build-client.mjs` concatenates the bridge's client bundle ahead
       * of this one and parks each factory it registers in a map, so this half can
       * mount that UI itself. Resolving it from the loader registry instead would
       * depend on how DSH keys registrations, which is not this plugin's contract.
       */
      const bridgeFactory = window.__DSH_BUNDLED_BRIDGE_CLIENTS__?.get?.('dsh-workbuddy-switcher-bridge');
      let bridgeClient;
      if (typeof bridgeFactory === 'function') {
        try {
          bridgeClient = bridgeFactory(require);
        } catch (error) {
          console.error('dsh-workbuddy-switcher: bundled WorkBuddy UI failed to load', error);
        }
      }

      const ROUTE = '/plugins/dsh-workbuddy-switcher/accounts';

      /**
       * Re-read the Host model catalog in this tab.
       *
       * `resetGeneration()` is deliberate rather than `refresh()`: it clears the
       * catalog value first, which makes every selector drop its current
       * selection for one render. That unmounts the composer's WorkBuddy probe
       * control and — because its React key is `provider:model` — remounts it
       * afterwards, and its mount effect is the *only* thing that re-reads the
       * account's credit balance. A plain `refresh()` keeps the same model id,
       * so the component never remounts and the badge would keep showing the
       * previous account's balance after a switch.
       *
       * Assigned by {@link apply} once the `modelDirectories` service exists;
       * stays a no-op when this Host generation does not expose it.
       */
      let refreshHostModelCatalog = () => {};

      /**
       * Ask the Host to rebuild the model catalog behind every selector.
       *
       * @returns whether a refresh was actually requested.
       */
      function refreshModelPicker() {
        try {
          refreshHostModelCatalog();
          return true;
        } catch {
          return false;
        }
      }

      const zh = {
        title: 'WorkBuddy 账号切换',
        intro:
          '从账号库中选择一个账号，插件会把它设为 WorkBuddy 的凭据来源，并立刻刷新模型列表 —— 不用重启 DSH，也不用打开 WorkBuddy 客户端。',
        dir: '账号库',
        current: '当前使用',
        following: '未指定，跟随 WorkBuddy 客户端',
        none: '账号库里还没有账号。先在本机登录一次 WorkBuddy，然后点「导入当前账号」。',
        import: '导入当前账号',
        importing: '导入中…',
        use: '切换到此账号',
        using: '使用中',
        follow: '恢复跟随客户端',
        remove: '删除',
        removeConfirm: '确认删除',
        refresh: '刷新模型',
        loading: '读取中…',
        uid: '账号',
        total: '共',
        clientNew: '客户端已登录新账号，尚未导入：',
        cooldown: '冷却至',
        cooldownModel: '限流模型',
        cooldownAccount: '账号额度',
        cooldownModelHint: '只有这个模型被限流，其他模型仍可用这个账号',
        autoRotate: '额度用尽时自动切号',
        autoRotateHint: '命中 429 / 402 时自动换下一个账号并重试当前请求',
        autoRefresh: '自动刷新即将过期的登录',
        autoRefreshHint:
          '访问令牌即将过期时自动用刷新令牌续期（模型请求前 5 分钟内，以及签到遇到 401 时）。默认关闭；开启后会自动换新令牌，关闭时过期需在 WorkBuddy 客户端重新登录并导入。',
        autoRefreshOn: '已开启自动刷新即将过期的登录。',
        autoRefreshOff: '已关闭自动刷新；令牌不再自动续期，过期后请重新登录并导入。',
        clearShort: '解除',
        // A cooldown badge carries the button that clears it, so the visible text
        // only has to say "undo this one": the scope is the badge right next to it.
        clearCooldownHint: '额度已恢复时点这里，清掉整个账号的冷却',
        clearAccountLabel: '解除冷却：账号额度',
        clearModelLabel: (model) => `解除该模型冷却：${model}`,
        checkin: '每日签到',
        checkinHint: '每天自动领取 WorkBuddy 的签到积分；签到季之外自动跳过',
        checkinAll: '全部签到',
        checkinOne: '签到',
        checkinClaimed: (credit, streak) =>
          `已领 +${credit}${typeof streak === 'number' && streak > 0 ? ` · 连签 ${streak} 天` : ''}`,
        checkinAlready: (credit, streak) =>
          `今日已签${typeof credit === 'number' ? ` +${credit}` : ''}${typeof streak === 'number' && streak > 0 ? ` · 连签 ${streak} 天` : ''}`,
        checkinInactive: '签到季未开启',
        checkinRegion: '国际版无签到',
        checkinPending: '待领取',
        checkinFailed: '签到失败',
        checkinResult: {
          claimed: '已领取',
          already: '今日已签',
          inactive: '未开启',
          region: '不适用',
          pending: '待领取',
          auth: '令牌失效',
          network: '网络异常',
          unknown: '异常',
        },
        // A rejected refresh token is not something waiting fixes: the account has
        // to be signed in again and imported. Saying 「令牌失效」 alone left people
        // retrying an account that could never recover, so the row owns the verb.
        dead: '需重新登录',
        deadHint: 'WorkBuddy 拒绝了该账号的刷新令牌，等待不会恢复。在客户端登录该账号后点「导入当前账号」；在此之前它不会参与自动换号。',
        reimport: '重新导入',
        reimportHint: '用 WorkBuddy 客户端当前的登录覆盖这个存档的令牌。先在客户端登录这个账号，再点这里。',
        reimported: (name) => `已用客户端的登录覆盖 ${name} 的令牌，失效标记已清除。`,
        reimportSame: '客户端当前登录的不是这个账号，未覆盖。',
        checkinSummary: (done, total) => `今日签到 ${done}/${total}`,
        creditPoints: (total) => `积分 ${total}`,
        creditPointsUnlimited: '积分 无限',
        creditPointsFailed: '积分 —',
        creditPointsHint: '当前可用积分（来自 WorkBuddy 余额）',
        creditPointsError: (reason) => `积分获取失败：${reason}`,
        creditPointsTotal: (total) => `共 ${total} 积分`,
        creditPointsTotalHint: '当前可用积分合计（获取失败的账号不计入）',
        checkinOn: '已开启每日自动签到。',
        checkinOff: '已关闭每日自动签到；手动签到仍然可用。',
        checkinBusy: '签到中…',
        checkinDone: (claimed, done, total) =>
          `签到完成：今日 ${done}/${total} 已签${claimed > 0 ? `，本次新领 +${claimed}` : ''}`,
        holdUntil: '手动选定保留至',
        holdHint: '手动切换后 24 小时内不会自动切回更优账号；只有被限流时才会自动换号',
        expires: '令牌到期',
        refreshExpires: '刷新令牌到期',
        regionCn: '国内版',
        regionGlobal: '国际版',
        fail: '操作失败',
        applied: (state) => `已切换，模型已刷新${state}`,
        refreshed: (state) => `模型列表已刷新${state}`,
        imported: '已导入新账号。',
        cleared: (state) => `已恢复跟随客户端，模型已刷新${state}`,
        deleted: '已删除。',
        expired: '已过期',
        fabLabel: '切换 WorkBuddy 账号',
        fabShort: 'WB',
        close: '关闭',
        noActive: '跟随客户端',
        refreshOk: '（成功）',
        refreshSkipped: '（插件未就绪，稍后会自动更新）',
        exportBundle: '导出凭证',
        importBundle: '导入凭证',
        exporting: '导出中…',
        importing: '导入中…',
        exportWarning:
          '导出的文件是明文令牌，等于这些账号的登录凭据。请只放进你自己的加密存储，用完删除。',
        exported: (n) => `已导出 ${n} 个账号。文件里是明文令牌，请妥善保管。`,
        exportEmpty: '账号库里没有可导出的账号。',
        importSummary: (added, refreshed, kept) =>
          `导入完成：新增 ${added}，更新 ${refreshed}，保留本地 ${kept}。`,
        importBadFile: '这个文件不是本插件导出的凭证包。',
        importReadFail: '读取文件失败',
      };

      const styles = {
        root: {
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
          fontSize: '13px',
          color: 'var(--dsw-alias-label-primary)',
        },
        intro: {
          margin: 0,
          color: 'var(--dsw-alias-label-tertiary)',
          fontSize: '12px',
          lineHeight: '18px',
        },
        meta: { display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' },
        dir: {
          fontFamily: 'monospace',
          fontSize: '11px',
          color: 'var(--dsw-alias-label-tertiary)',
          wordBreak: 'break-all',
        },
        bar: { display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' },
        button: {
          font: 'inherit',
          fontSize: '12px',
          padding: '4px 10px',
          borderRadius: '6px',
          border: '0.5px solid var(--dsw-alias-border-l2)',
          background: 'transparent',
          color: 'var(--dsw-alias-label-primary)',
          cursor: 'pointer',
        },
        buttonPrimary: {
          font: 'inherit',
          fontSize: '12px',
          padding: '4px 10px',
          borderRadius: '6px',
          border: '0.5px solid var(--dsw-alias-border-l2)',
          background: 'var(--dsw-alias-bg-l2)',
          color: 'var(--dsw-alias-label-primary)',
          cursor: 'pointer',
        },
        buttonDanger: {
          font: 'inherit',
          fontSize: '12px',
          padding: '4px 10px',
          borderRadius: '6px',
          border: '0.5px solid var(--dsw-alias-border-l2)',
          background: 'transparent',
          color: 'var(--dsw-alias-label-tertiary)',
          cursor: 'pointer',
        },
        list: { display: 'flex', flexDirection: 'column', gap: '6px' },
        card: {
          display: 'flex',
          flexDirection: 'column',
          gap: '6px',
          padding: '8px 10px',
          borderRadius: '8px',
          border: '0.5px solid var(--dsw-alias-border-l2)',
        },
        cardActive: {
          display: 'flex',
          flexDirection: 'column',
          gap: '6px',
          padding: '8px 10px',
          borderRadius: '8px',
          border: '1px solid var(--dsw-alias-label-accent, var(--dsw-alias-border-l2))',
          background: 'var(--dsw-alias-bg-l2)',
        },
        row: { display: 'flex', gap: '10px', alignItems: 'baseline', flexWrap: 'wrap' },
        name: { fontWeight: 600 },
        tag: {
          fontSize: '11px',
          padding: '1px 6px',
          borderRadius: '4px',
          border: '0.5px solid var(--dsw-alias-border-l2)',
          color: 'var(--dsw-alias-label-tertiary)',
        },
        tagCooling: {
          color: 'var(--dsw-alias-label-secondary)',
          fontVariantNumeric: 'tabular-nums',
        },
        /**
         * One cooldown badge plus the button that clears exactly that cooldown.
         *
         * They are one inline-flex group on purpose: a row that wraps can break
         * between any two spans, and a clear button that ends up one line away from
         * its badge — next to a different model's badge — is indistinguishable from
         * the bug this pairing fixes. Keeping them nowrap and together makes the
         * association visual rather than textual.
         */
        cooldownGroup: {
          display: 'inline-flex',
          alignItems: 'center',
          gap: '4px',
          flexWrap: 'nowrap',
          // Shrink as a unit when the panel is narrow (the floating popover is
          // `min(420px, 100vw - 40px)`), so a long model id cannot push the chip
          // out of the card. The badge's own text is what gives way, never the
          // badge/chip pairing.
          flex: '0 1 auto',
          minWidth: 0,
          maxWidth: '100%',
        },
        /**
         * The badge inside {@link cooldownGroup}; wraps its own text when squeezed.
         *
         * `styles.tag` alone leaves the text on one line, which combined with the
         * group's nowrap would overflow a narrow popover rather than reflow.
         */
        cooldownTag: {
          whiteSpace: 'normal',
          overflowWrap: 'anywhere',
          minWidth: 0,
        },
        /** Compact「解除」chip that sits inside {@link cooldownGroup}. */
        tagButton: {
          font: 'inherit',
          fontSize: '11px',
          lineHeight: '16px',
          padding: '0 6px',
          borderRadius: '4px',
          border: '0.5px solid var(--dsw-alias-border-l2)',
          background: 'transparent',
          color: 'var(--dsw-alias-label-secondary)',
          cursor: 'pointer',
          // The chip keeps its width; it is the fixed end of the pair.
          flex: '0 0 auto',
          whiteSpace: 'nowrap',
        },
        tagButtonBusy: { opacity: 0.55, cursor: 'default' },
        tagCheckin: {
          color: 'var(--dsw-alias-label-secondary)',
        },
        tagCheckinFail: {
          color: 'var(--dsw-alias-label-danger, inherit)',
        },
        points: {
          fontSize: '11px',
          color: 'var(--dsw-alias-label-secondary)',
          fontVariantNumeric: 'tabular-nums',
          whiteSpace: 'nowrap',
        },
        pointsError: {
          color: 'var(--dsw-alias-label-tertiary)',
        },
        checkbox: { display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px' },
        note: { fontSize: '11px', color: 'var(--dsw-alias-label-tertiary)' },
        banner: {
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          flexWrap: 'wrap',
          padding: '7px 10px',
          borderRadius: '8px',
          border: '0.5px solid var(--dsw-alias-border-l2)',
          background: 'var(--dsw-alias-bg-l2)',
          fontSize: '12px',
        },
        error: { fontSize: '12px', color: 'var(--dsw-alias-label-danger, inherit)' },
        ok: { fontSize: '12px', color: 'var(--dsw-alias-label-tertiary)' },
        mono: { fontFamily: 'monospace', fontSize: '11px' },
        panel: {
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
          padding: '13px 15px',
          border: '1px solid var(--dsw-alias-border-l2)',
          borderRadius: 12,
          background: 'var(--dsw-alias-bg-module-platform)',
          color: 'var(--dsw-alias-label-primary)',
        },
        overlay: {
          position: 'fixed',
          bottom: 16,
          right: 20,
          zIndex: 30,
          width: 'min(420px, calc(100vw - 40px))',
          pointerEvents: 'auto',
          maxHeight: 'calc(100vh - 120px)',
          overflowY: 'auto',
          boxSizing: 'border-box',
          boxShadow: '0 8px 28px rgba(0, 0, 0, 0.16)',
        },
        fab: {
          position: 'fixed',
          bottom: 16,
          right: 20,
          zIndex: 30,
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          padding: '7px 12px',
          borderRadius: 999,
          border: '1px solid var(--dsw-alias-border-l2)',
          background: 'var(--dsw-alias-bg-module-platform)',
          color: 'var(--dsw-alias-label-primary)',
          font: 'inherit',
          fontSize: 12,
          cursor: 'pointer',
          pointerEvents: 'auto',
          boxShadow: '0 4px 16px rgba(0, 0, 0, 0.14)',
        },
        fabDot: {
          width: 7,
          height: 7,
          borderRadius: '50%',
          background: 'var(--dsw-alias-label-accent, #4c8dff)',
          flex: '0 0 auto',
        },
      };

      /**
       * Ask `dsh-workbuddy-switcher` to re-read its credential and re-fetch the
       * model catalog right now, instead of waiting for its 30-second sweep.
       *
       * The plugin's control route is write-gated by a per-process probe key, so
       * this reads the status document first (same origin) and replays that key
       * on the refresh call. Both variants are nudged; a signed-out one answers
       * `signed-out` and costs nothing.
       *
       * Running this from the browser is deliberate: it needs only a page
       * reload to take effect, not a DSH restart.
       *
       * @returns the per-variant outcomes, or `undefined` when the plugin is absent.
       */
      async function nudgeWorkBuddy() {
        const outcomes = [];
        for (const suffix of ['', '/ai']) {
          const base = `/plugins/dsh-workbuddy-switcher${suffix}`;
          try {
            const statusResponse = await fetch(`${base}/status`, {
              credentials: 'same-origin',
              cache: 'no-store',
              headers: { accept: 'application/json' },
            });
            if (!statusResponse.ok) {
              outcomes.push({ variant: suffix === '' ? 'cn' : 'ai', state: `status-http-${statusResponse.status}` });
              continue;
            }
            const status = await statusResponse.json().catch(() => undefined);
            const key = status?.probeKey;
            if (typeof key !== 'string' || key === '') {
              outcomes.push({ variant: suffix === '' ? 'cn' : 'ai', state: 'no-probe-key' });
              continue;
            }
            const probeResponse = await fetch(`${base}/probe`, {
              method: 'POST',
              credentials: 'same-origin',
              headers: { 'Content-Type': 'application/json', 'X-WorkBuddy-Probe-Key': key },
              body: JSON.stringify({ action: 'refresh' }),
            });
            const body = await probeResponse.json().catch(() => undefined);
            outcomes.push({
              variant: suffix === '' ? 'cn' : 'ai',
              state: probeResponse.ok ? (body?.state ?? 'ok') : `probe-http-${probeResponse.status}`,
              ...(typeof body?.reason === 'string' ? { reason: body.reason } : {}),
            });
          } catch (failure) {
            outcomes.push({
              variant: suffix === '' ? 'cn' : 'ai',
              state: 'error',
              reason: failure instanceof Error ? failure.message : String(failure),
            });
          }
        }
        return outcomes;
      }

      /**
       * Summarize a nudge outcome for the status line.
       *
       * @param outcomes - per-variant results, or `undefined` when not attempted.
       * @returns a short suffix, empty when a variant actually refreshed.
       */
      function refreshStateOf(outcomes) {
        if (!Array.isArray(outcomes)) return zh.refreshSkipped;
        if (outcomes.some((outcome) => outcome.state === 'refreshed')) return '';
        const failures = outcomes.filter((outcome) => outcome.state !== 'signed-out');
        return failures.length === 0 ? '' : zh.refreshSkipped;
      }

      function fmtDate(ms) {
        if (typeof ms !== 'number' || ms <= 0) return '—';
        const date = new Date(ms);
        const text = date.toLocaleString(undefined, {
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
        });
        return date.getTime() <= Date.now() ? `${text} (${zh.expired})` : text;
      }

      /** Short clock for a cooldown badge: `MM-DD HH:mm`, with a date-less form for today. */
      function fmtClock(ms) {
        if (typeof ms !== 'number' || ms <= 0) return '—';
        const date = new Date(ms);
        const sameDay = date.toDateString() === new Date().toDateString();
        return date.toLocaleString(undefined, {
          ...(sameDay ? {} : { month: '2-digit', day: '2-digit' }),
          hour: '2-digit',
          minute: '2-digit',
        });
      }

      function shortUid(uid) {
        return typeof uid === 'string' && uid.length > 13 ? `${uid.slice(0, 8)}…${uid.slice(-4)}` : uid || '—';
      }

      /**
       * The row title for one account: its masked phone when known.
       *
       * Every account is the same kind of thing — a WorkBuddy login — so the uid
       * says nothing a user can act on, while the phone is how they recognise the
       * account they just added. WorkBuddy only ever exposes the masked form
       * (`180****0331`), so that is all this ever shows; archives captured before
       * the phone was recorded still fall back to the short uid.
       *
       * @param account - one row from `state.accounts`.
       * @returns the label to render.
       */
      function labelOf(account) {
        // `accountLabel` lives in ./format.js so the host and the archive shapes
        // share one rule; this mirror exists because the client bundle is built
        // from this file alone and cannot import the host module.
        const nickname = typeof account.nickname === 'string' ? account.nickname.trim() : '';
        // Accept the masked form only: a future WorkBuddy build that starts sending
        // a full number must not have it rendered (or logged) by this plugin.
        const masked = /^(?:\+?86[-\s]?)?(\d{3})\*{2,6}(\d{4})$/.exec(nickname);
        if (masked !== null) return `${masked[1]}****${masked[2]}`;
        return shortUid(account.uid);
      }

      /** Shared data layer: loads the account list and exposes the actions. */
      function useAccounts() {
        const [state, setState] = react.useState(undefined);
        const [error, setError] = react.useState(undefined);
        const [busy, setBusy] = react.useState(undefined);
        const [ok, setOk] = react.useState(undefined);
        const mounted = react.useRef(false);
        /**
         * The check-in request already in flight, if any.
         *
         * A ref rather than state on purpose: it is read and written inside the
         * click handler itself, so it has to be current at the instant of the
         * click — state would lag a render behind and let the second click of a
         * burst through.
         */
        const pendingCheckin = react.useRef(undefined);
        /** Latest archived file list, kept in a ref so the poller reads it without re-subscribing. */
        const known = react.useRef('');

        const load = react.useCallback(async (signal) => {
          try {
            const response = await fetch(ROUTE, {
              credentials: 'same-origin',
              cache: 'no-store',
              headers: { accept: 'application/json' },
              ...(signal === undefined ? {} : { signal }),
            });
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            const value = await response.json();
            if (!mounted.current || (signal !== undefined && signal.aborted)) return;
            setState(value);
            setError(undefined);
            return value;
          } catch (failure) {
            if (failure?.name === 'AbortError') return undefined;
            if (!mounted.current) return undefined;
            setError(failure instanceof Error ? failure.message : String(failure));
            return undefined;
          }
        }, []);

        react.useEffect(() => {
          mounted.current = true;
          const controller = new AbortController();
          load(controller.signal);
          return () => {
            mounted.current = false;
            controller.abort();
          };
        }, [load]);

        // Poll the archive directory, so an account signed in through the desktop
        // app appears without the user pressing anything. The host's own sweep
        // archives a new login within ~20 s; this poll is what makes the result
        // visible without a reload.
        react.useEffect(() => {
          const timer = window.setInterval(() => {
            void (async () => {
              const next = await load();
              if (next === undefined || !mounted.current) return;
              // The phone label arrives later than the file for an older archive
              // (the host backfills it when that account is signed in again), so
              // the signature covers the label as well as the file set — otherwise
              // a row would keep showing its uid until the next reload.
              const signature = (next.accounts ?? [])
                .map((account) => `${account.file}:${account.nickname ?? ''}`)
                .join('|');
              if (signature !== known.current) known.current = signature;
            })();
          }, 10000);
          return () => window.clearInterval(timer);
        }, [load]);

        const run = react.useCallback(
          async (label, body) => {
            setBusy(label);
            setOk(undefined);
            setError(undefined);
            try {
              const response = await fetch(ROUTE, {
                method: 'POST',
                credentials: 'same-origin',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body),
              });
              const value = await response.json().catch(() => undefined);
              if (!response.ok) throw new Error(value?.error ?? `HTTP ${response.status}`);
              if (!mounted.current) return;
              // Toggling check-in touches nothing the model catalog knows about,
              // so it must not pay for a provider refresh nor claim one happened.
              if (body.action === 'set-auto-refresh') {
                setOk(body.enabled === true ? zh.autoRefreshOn : zh.autoRefreshOff);
                await load();
                return;
              }
              if (body.action === 'set-checkin') {
                setOk(body.enabled === true ? zh.checkinOn : zh.checkinOff);
                await load();
                return;
              }
              // A replace-import rewrote an archive's tokens, so the provider has
              // to re-read the credential; but the answer is more specific than
              // 「已导入新账号」 and says whether anything was actually replaced.
              if (body.action === 'import' && body.replace === true) {
                if (value?.file !== undefined) {
                  refreshModelPicker();
                  setOk(zh.reimported(value.nickname ?? value.uid ?? value.file));
                } else {
                  setOk(zh.reimportSame);
                }
                await load();
                return;
              }
              // The current host nudge runs on the host; an older host does not,
              // so the browser performs the same call itself. Exactly one of the
              // two runs, so the plugin's catalog endpoint is hit once.
              const outcomes =
                value?.refresh === undefined ? await nudgeWorkBuddy() : value.refresh.outcomes;
              refreshModelPicker();
              if (!mounted.current) return;
              const refreshState = refreshStateOf(outcomes);
              setOk(
                body.action === 'select'
                  ? zh.applied(refreshState)
                  : body.action === 'import'
                    ? zh.imported
                    : body.action === 'delete'
                      ? zh.deleted
                      : body.action === 'refresh'
                        ? zh.refreshed(refreshState)
                        : zh.cleared(refreshState),
              );
              await load();
            } catch (failure) {
              if (!mounted.current) return;
              setError(failure instanceof Error ? failure.message : String(failure));
            } finally {
              if (mounted.current) setBusy(undefined);
            }
          },
          [load],
        );

        /**
         * Refresh the WorkBuddy model catalog without changing the selection.
         *
         * This talks to `dsh-workbuddy-switcher` directly rather than posting
         * `refresh` to our own route, so it works even against a host running an
         * older build of this plugin that has no such action.
         */
        const refreshModels = react.useCallback(async () => {
          setBusy('refresh');
          setOk(undefined);
          setError(undefined);
          try {
            const outcomes = await nudgeWorkBuddy();
            refreshModelPicker();
            if (!mounted.current) return;
            setOk(zh.refreshed(refreshStateOf(outcomes)));
            await load();
          } catch (failure) {
            if (!mounted.current) return;
            setError(failure instanceof Error ? failure.message : String(failure));
          } finally {
            if (mounted.current) setBusy(undefined);
          }
        }, [load]);

        /**
         * Collect today's check-in credits, for one account or for all of them.
         *
         * Posts to the plugin's own route so the host does the network work with
         * the archive's own token; the browser only reports what came back. The
         * claim endpoint is idempotent, so a double click costs a wasted request
         * and cannot duplicate credits.
         *
         * Clicks are coalesced here as well as on the host, because a rapid burst
         * of them is easy to produce and each one would otherwise be a separate
         * round trip. `pendingCheckin` holds the request that is already running;
         * a click during it waits for that result instead of starting another.
         *
         * @param file - archive to collect, or undefined for every account.
         */
        const checkin = react.useCallback(
          async (file) => {
            if (pendingCheckin.current !== undefined) return pendingCheckin.current;
            const label = file === undefined ? 'checkin-all' : `checkin:${file}`;
            setBusy(label);
            setOk(undefined);
            setError(undefined);
            pendingCheckin.current = (async () => {
              try {
                const response = await fetch(ROUTE, {
                  method: 'POST',
                  credentials: 'same-origin',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ action: 'checkin', ...(file === undefined ? {} : { file }) }),
                });
                const value = await response.json().catch(() => undefined);
                if (!response.ok) throw new Error(value?.error ?? `HTTP ${response.status}`);
                const records = Object.values(value?.results ?? {});
                const claimed = records.filter((record) => record?.result === 'claimed').length;
                const done = records.filter(
                  (record) => record?.result === 'claimed' || record?.result === 'already',
                ).length;
                if (!mounted.current) return;
                setOk(zh.checkinDone(claimed, done, records.length));
                await load();
              } catch (failure) {
                if (!mounted.current) return;
                setError(failure instanceof Error ? failure.message : String(failure));
              } finally {
                pendingCheckin.current = undefined;
                if (mounted.current) setBusy(undefined);
              }
            })();
            return pendingCheckin.current;
          },
          [load],
        );

        /**
         * Download every archive as one bundle file.
         *
         * Plaintext by design (the user chose that), so it takes two clicks: the
         * first replaces the button with an explicit warning, the second writes
         * the file. That is the whole safeguard — the credentials are otherwise
         * indistinguishable from any other JSON on disk.
         */
        const exportBundle = react.useCallback(async () => {
          setBusy('export');
          setOk(undefined);
          setError(undefined);
          try {
            const response = await fetch(ROUTE, {
              method: 'POST',
              credentials: 'same-origin',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ action: 'export' }),
            });
            const value = await response.json().catch(() => undefined);
            if (!response.ok) throw new Error(value?.error ?? `HTTP ${response.status}`);
            const accounts = Array.isArray(value?.accounts) ? value.accounts : [];
            if (accounts.length === 0) {
              if (mounted.current) setOk(zh.exportEmpty);
              return;
            }
            const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
            const blob = new Blob([`${JSON.stringify(value, null, 2)}\n`], {
              type: 'application/json',
            });
            const url = URL.createObjectURL(blob);
            const anchor = document.createElement('a');
            anchor.href = url;
            anchor.download = `workbuddy-accounts-${stamp}.json`;
            document.body.appendChild(anchor);
            anchor.click();
            anchor.remove();
            // Revoke on the next task so the download has started.
            window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
            if (mounted.current) setOk(zh.exported(accounts.length));
          } catch (failure) {
            if (!mounted.current) return;
            setError(failure instanceof Error ? failure.message : String(failure));
          } finally {
            if (mounted.current) setBusy(undefined);
          }
        }, []);

        /**
         * Merge a previously exported bundle into this machine's archive.
         *
         * The file is read and parsed in the browser, then posted as JSON — the
         * host never learns a path, and the user picks the file through the
         * normal picker instead of typing one.
         */
        const importBundleFile = react.useCallback(
          async (file) => {
            setBusy('import-bundle');
            setOk(undefined);
            setError(undefined);
            try {
              const text = typeof file.text === 'function'
                ? await file.text()
                : await new Promise((resolve, reject) => {
                    const reader = new FileReader();
                    reader.onload = () => resolve(String(reader.result ?? ''));
                    reader.onerror = () => reject(reader.error ?? new Error(zh.importReadFail));
                    reader.readAsText(file);
                  });
              let bundle;
              try {
                bundle = JSON.parse(text);
              } catch {
                throw new Error(zh.importBadFile);
              }
              const response = await fetch(ROUTE, {
                method: 'POST',
                credentials: 'same-origin',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'import-bundle', bundle }),
              });
              const value = await response.json().catch(() => undefined);
              if (!response.ok) throw new Error(value?.error ?? `HTTP ${response.status}`);
              if (!mounted.current) return;
              setOk(
                zh.importSummary(
                  (value?.added ?? []).length,
                  (value?.refreshed ?? []).length,
                  (value?.kept ?? []).length,
                ),
              );
              await load();
            } catch (failure) {
              if (!mounted.current) return;
              setError(failure instanceof Error ? failure.message : String(failure));
            } finally {
              if (mounted.current) setBusy(undefined);
            }
          },
          [load],
        );

        return {
          state,
          error,
          busy,
          ok,
          run,
          load,
          refreshModels,
          checkin,
          exportBundle,
          importBundleFile,
          setOk,
        };
      }

      /**
       * Short model name for a cooldown badge.
       *
       * Upstream model ids carry a vendor prefix and a long suffix; the tail is
       * what distinguishes them ("claude-sonnet-4-5" vs "claude-opus-4-1"), so the
       * badge keeps the tail and drops the rest.
       *
       * @param model - upstream model id.
       * @returns a label short enough for a tag.
       */
      function shortModel(model) {
        if (typeof model !== 'string' || model === '') return '—';
        return model.length > 28 ? `…${model.slice(-27)}` : model;
      }

      /**
       * Wording for one account's check-in badge.
       *
       * Every state the host can report has its own line, because "did my daily
       * credits arrive?" is the whole reason this feature exists and a generic
       * "failed" would leave the user checking the WorkBuddy app by hand.
       *
       * @param record - `state.checkin.accounts[file]`, or null/undefined.
       * @returns `{ text, failed }`, or undefined when there is nothing to show.
       */
      function checkinBadge(record) {
        if (record === undefined || record === null) return undefined;
        const result = record.result;
        const streak = typeof record.streakDays === 'number' ? record.streakDays : undefined;
        // A record from a previous day is history: say it is waiting for today's
        // run rather than let yesterday's "+100" look like today's.
        if (record.today !== true) return undefined;
        if (result === 'claimed') {
          return { text: zh.checkinClaimed(record.credit ?? 100, streak), failed: false };
        }
        if (result === 'already') {
          return { text: zh.checkinAlready(record.credit, streak), failed: false };
        }
        if (result === 'inactive') {
          return {
            text:
              typeof record.endTime === 'string'
                ? `${zh.checkinInactive} · ${record.endTime.slice(0, 10)} 结束`
                : zh.checkinInactive,
            failed: false,
          };
        }
        if (result === 'region') return { text: zh.checkinRegion, failed: false };
        if (result === 'pending') return { text: zh.checkinPending, failed: false };
        return {
          text: `${zh.checkinFailed} · ${zh.checkinResult[result] ?? result}`,
          failed: true,
        };
      }

      /** How many accounts are settled for today, out of the applicable ones. */
      function checkinTally(state) {
        const accounts = state?.accounts ?? [];
        const records = state?.checkin?.accounts ?? {};
        let done = 0;
        let total = 0;
        for (const account of accounts) {
          if (account.region === 'global') continue;
          total += 1;
          const result = records[account.file]?.result;
          if (result === 'claimed' || result === 'already') done += 1;
        }
        return { done, total };
      }

      /** The account list body shared by the settings card and the floating panel. */
      function AccountList({ view, compact }) {
        const { state, busy, run, checkin } = view;
        const [confirming, setConfirming] = react.useState(undefined);
        const accounts = state?.accounts ?? [];
        const selectedFile = state?.selectedFile ?? null;

        if (accounts.length === 0) {
          return jsx('p', { style: styles.note, children: zh.none });
        }
        return jsxs('div', {
          style: styles.list,
          children: accounts.map((account) => {
            // One badge per live cooldown scope: `model: null` is the whole
            // account, anything else is that model only. Rendering them
            // separately is the point — a login limited on one model must not look
            // like an exhausted login.
            const scopes = Array.isArray(account.cooldowns) ? account.cooldowns : [];
            // Named `badge`, not `checkin`: the action callback sharing that name
            // is what the row's button calls, and shadowing it would make the
            // button throw instead of collecting credits.
            const checkinRecord = state?.checkin?.accounts?.[account.file];
            const badge = checkinBadge(checkinRecord);
            // Live remaining credit fetched by the Host from the billing endpoint.
            // `null`/missing means no answer is cached yet; `error` means the read failed.
            const credit = state?.credits?.[account.file];
            return jsxs(
              'div',
              {
                style: account.file === selectedFile ? styles.cardActive : styles.card,
                children: [
                  jsxs('div', {
                    style: styles.row,
                    children: [
                      jsx('span', { style: styles.name, children: labelOf(account) }),
                      jsx('span', {
                        style: styles.tag,
                        children: account.region === 'global' ? zh.regionGlobal : zh.regionCn,
                      }),
                      account.enterpriseId
                        ? jsx('span', { style: styles.tag, children: 'Enterprise' })
                        : null,
                      account.file === selectedFile
                        ? jsx('span', { style: styles.tag, children: zh.using })
                        : null,
                      // A dead login is a state of the *account*, not of today's
                      // check-in, so it gets its own badge whether or not the
                      // sweep produced a record.
                      account.dead === true
                        ? jsx('span', {
                            style: { ...styles.tag, ...styles.tagCheckin, ...styles.tagCheckinFail },
                            title: account.deadHint ?? zh.deadHint,
                            children: zh.dead,
                          })
                        : null,
                      badge === undefined
                        ? null
                        : jsx('span', {
                            style: {
                              ...styles.tag,
                              ...styles.tagCheckin,
                              ...(badge.failed ? styles.tagCheckinFail : {}),
                            },
                            title: state?.checkin?.accounts?.[account.file]?.reason || zh.checkinHint,
                            children: badge.text,
                          }),
                      // One group per live cooldown: the badge and the button that
                      // clears exactly that scope travel together. They used to be
                      // rendered apart — badges here, clear buttons in the action
                      // bar — which made two model-scoped cooldowns produce two
                      // identical 「解除该模型冷却」 buttons with nothing saying
                      // which model each would unbench.
                      scopes.map((scope) => {
                        const label = `clear-cooldown:${account.file}:${scope.model ?? ''}`;
                        return jsxs(
                          'span',
                          {
                            style: styles.cooldownGroup,
                            // Machine-readable pair for tests and for a future
                            // tooltip layer: 'account' or the model id.
                            'data-cooldown': scope.model === null ? 'account' : scope.model,
                            children: [
                              jsx('span', {
                                style: {
                                  ...styles.tag,
                                  ...styles.tagCooling,
                                  ...styles.cooldownTag,
                                  // A scope that does not block the routed model is
                                  // still worth showing, but quietly: the login works
                                  // for what the user is about to send.
                                  ...(account.blocked === false ? { opacity: 0.65 } : {}),
                                },
                                title: scope.reason ?? undefined,
                                children:
                                  scope.model === null
                                    ? `${zh.cooldownAccount} ${fmtClock(scope.untilMs)}`
                                    : `${shortModel(scope.model)} ${zh.cooldown} ${fmtClock(scope.untilMs)}`,
                              }),
                              jsx('button', {
                                type: 'button',
                                style: {
                                  ...styles.tagButton,
                                  ...(busy !== undefined ? styles.tagButtonBusy : {}),
                                },
                                // The visible text is the same for every scope, so
                                // the accessible name and the tooltip carry the
                                // target: the badge sidesteps the ambiguity, these
                                // two make it explicit for screen readers.
                                title:
                                  scope.model === null
                                    ? (scope.reason ?? zh.clearCooldownHint)
                                    : zh.cooldownModelHint,
                                'aria-label':
                                  scope.model === null
                                    ? zh.clearAccountLabel
                                    : zh.clearModelLabel(scope.model),
                                disabled: busy !== undefined,
                                onClick: () =>
                                  run(label, {
                                    action: 'clear-cooldown',
                                    file: account.file,
                                    ...(scope.model === null ? {} : { model: scope.model }),
                                  }),
                                children: zh.clearShort,
                              }),
                            ],
                          },
                          `${account.file}:${scope.model ?? '*'}@${scope.untilMs}`,
                        );
                      }),
                    ],
                  }),
                  compact
                    ? null
                    : jsxs('div', {
                        style: styles.row,
                        children: [
                          jsx('span', { style: styles.mono, children: account.uid || '—' }),
                          jsx('span', {
                            style: styles.note,
                            children: `${zh.refreshExpires}: ${fmtDate(account.refreshExpiresAtMs)}`,
                          }),
                        ],
                      }),
                  jsxs('div', {
                    style: styles.bar,
                    children: [
                      account.file === selectedFile
                        ? null
                        : jsx('button', {
                            type: 'button',
                            style: styles.buttonPrimary,
                            disabled: busy !== undefined,
                            onClick: () =>
                              run(`select:${account.file}`, { action: 'select', file: account.file }),
                            children: busy === `select:${account.file}` ? zh.loading : zh.use,
                          }),
                      jsx('button', {
                        type: 'button',
                        style: styles.buttonDanger,
                        disabled: busy !== undefined,
                        onClick: () => {
                          if (confirming === account.file) {
                            setConfirming(undefined);
                            run(`delete:${account.file}`, { action: 'delete', file: account.file });
                          } else {
                            setConfirming(account.file);
                          }
                        },
                        children:
                          confirming === account.file
                            ? zh.removeConfirm
                            : busy === `delete:${account.file}`
                              ? zh.loading
                              : zh.remove,
                      }),
                      // Cooldowns are cleared from their own badge above, one
                      // button per scope, so this bar stays account-level only.
                      // A manual check-in is offered whatever today's state is:
                      // it is how the user answers "the badge looks wrong" and how
                      // they collect an account that was added after the sweep.
                      account.region === 'global'
                        ? null
                        : jsx('button', {
                            type: 'button',
                            style: styles.button,
                            title: zh.checkinHint,
                            disabled: busy !== undefined,
                            onClick: () => void checkin(account.file),
                            children: busy === `checkin:${account.file}` ? zh.checkinBusy : zh.checkinOne,
                          }, `checkin:${account.file}`),
                      // The account's actual remaining points (WorkBuddy billing
                      // balance) sit right after the check-in button. This is not
                      // the check-in tally above: that number counts season
                      // check-ins, not credits the account can still spend.
                      credit === undefined || credit === null
                        ? null
                        : jsx('span', {
                            style: {
                              ...styles.points,
                              ...(credit.error !== undefined ? styles.pointsError : {}),
                            },
                            title:
                              credit.error !== undefined
                                ? zh.creditPointsError(credit.error)
                                : zh.creditPointsHint,
                            children:
                              credit.error !== undefined
                                ? zh.creditPointsFailed
                                : credit.unlimited === true
                                  ? zh.creditPointsUnlimited
                                  : zh.creditPoints(credit.total),
                          }, `credit-points:${account.file}`),
                      // Only a dead row needs this. Importing is not a replacement
                      // for the sweep's phone patch: there the app's older tokens
                      // must be ignored, while here they are the whole point.
                      account.dead === true
                        ? jsx('button', {
                            type: 'button',
                            style: styles.button,
                            title: zh.reimportHint,
                            disabled: busy !== undefined,
                            onClick: () =>
                              run(`reimport:${account.file}`, {
                                action: 'import',
                                replace: true,
                                uid: account.uid,
                              }),
                            children: busy === `reimport:${account.file}` ? zh.loading : zh.reimport,
                          }, `reimport:${account.file}`)
                        : null,
                    ],
                  }),
                ],
              },
              account.file,
            );
          }),
        });
      }

      /** Status line + action buttons shared by both surfaces. */
      function Footer({ view }) {
        const { state, busy, run, error, ok, refreshModels, exportBundle, importBundleFile, checkin } = view;
        const selectedFile = state?.selectedFile ?? null;
        const accounts = state?.accounts ?? [];
        const selected = accounts.find((account) => account.file === selectedFile);
        const tally = checkinTally(state);
        const checkinEnabled = state?.checkin?.enabled !== false;
        // Sum the live remaining balances the Host caches; failed reads and
        // unlimited accounts contribute nothing to the finite total.
        const creditValues = accounts.map((account) => {
          const credit = state?.credits?.[account.file];
          return credit !== null && credit !== undefined && credit.error === undefined &&
            credit.unlimited !== true && typeof credit.total === 'number'
            ? credit.total
            : null;
        });
        const hasCredits = creditValues.some((value) => value !== null);
        const creditsTotal = creditValues.reduce(
          (sum, value) => sum + (value === null ? 0 : value),
          0,
        );

        // Export writes a plaintext bundle in one click. The warning travels with
        // the file (its `warning` field) and in the button's tooltip, rather than
        // blocking the click — a confirmation step here only added friction.
        const fileInput = react.useRef(null);

        // The desktop app can sign in to an account that has no archive yet. Say so
        // instead of leaving the user to wonder why their new account is missing.
        const clientUid = state?.clientAccount?.uid;
        const archived = clientUid === undefined || clientUid === ''
          ? undefined
          : accounts.find((account) => account.uid === clientUid);

        const exportButton = jsx('button', {
          type: 'button',
          style: styles.button,
          disabled: busy !== undefined || accounts.length === 0,
          title: zh.exportWarning,
          onClick: () => void exportBundle(),
          children: busy === 'export' ? zh.exporting : zh.exportBundle,
        });

        return jsxs('div', {
          style: { display: 'flex', flexDirection: 'column', gap: 8 },
          children: [
            jsxs('div', {
              style: styles.row,
              children: [
                jsx('span', { style: styles.note, children: `${zh.current}: ` }),
                jsx('span', {
                  style: styles.name,
                  children: selected === undefined ? zh.following : labelOf(selected),
                }),
                jsx('span', { style: styles.note, children: `${zh.total}: ${accounts.length}` }),
                // One glance answers "are my daily credits in?" without reading
                // every row.
                tally.total === 0
                  ? null
                  : jsx('span', {
                      style: styles.tag,
                      children: zh.checkinSummary(tally.done, tally.total),
                    }),
                typeof state?.activeModel === 'string' && state.activeModel !== ''
                  ? jsx('span', {
                      style: styles.tag,
                      title: zh.cooldownModelHint,
                      children: `${zh.cooldownModel}: ${shortModel(state.activeModel)}`,
                    })
                  : null,
                // A hand-picked account stays put for a day. Say so, otherwise the
                // absence of the usual reclaim looks like the sweep is broken.
                typeof state?.holdUntilMs === 'number'
                  ? jsx('span', {
                      style: styles.tag,
                      title: zh.holdHint,
                      children: `${zh.holdUntil} ${fmtClock(state.holdUntilMs)}`,
                    })
                  : null,
              ],
            }),
            clientUid === undefined || clientUid === '' || archived !== undefined
              ? null
              : jsxs('div', {
                  style: styles.banner,
                  children: [
                    jsx('span', {
                      children: `${zh.clientNew} ${shortUid(clientUid)}`,
                    }),
                    jsx('button', {
                      type: 'button',
                      style: styles.button,
                      disabled: busy !== undefined,
                      onClick: () => run('import', { action: 'import' }),
                      children: busy === 'import' ? zh.importing : zh.import,
                    }),
                  ],
                }),
            jsxs('div', {
              style: styles.bar,
              children: [
                jsx('button', {
                  type: 'button',
                  style: styles.button,
                  disabled: busy !== undefined,
                  onClick: () => run('import', { action: 'import' }),
                  children: busy === 'import' ? zh.importing : zh.import,
                }),
                selectedFile === null
                  ? null
                  : jsx('button', {
                      type: 'button',
                      style: styles.button,
                      disabled: busy !== undefined,
                      onClick: () => run('clear', { action: 'clear' }),
                      children: zh.follow,
                    }),
                jsx('button', {
                  type: 'button',
                  style: styles.button,
                  disabled: busy !== undefined,
                  onClick: () => refreshModels(),
                  children: busy === 'refresh' ? zh.loading : zh.refresh,
                }),
                jsx('button', {
                  type: 'button',
                  style: styles.button,
                  disabled: busy !== undefined || tally.total === 0,
                  title: zh.checkinHint,
                  onClick: () => void checkin(undefined),
                  children: busy === 'checkin-all' ? zh.checkinBusy : zh.checkinAll,
                }),
                hasCredits
                  ? jsx('span', {
                      style: styles.points,
                      title: zh.creditPointsTotalHint,
                      children: zh.creditPointsTotal(creditsTotal),
                    })
                  : null,
                exportButton,
                jsx('button', {
                  type: 'button',
                  style: styles.button,
                  disabled: busy !== undefined,
                  onClick: () => fileInput.current?.click(),
                  children: busy === 'import-bundle' ? zh.importing : zh.importBundle,
                }),
                jsx('input', {
                  ref: fileInput,
                  type: 'file',
                  accept: 'application/json,.json',
                  style: { display: 'none' },
                  onChange: (event) => {
                    const file = event.target.files?.[0];
                    // Reset first so picking the same file twice still fires.
                    event.target.value = '';
                    if (file !== undefined) void importBundleFile(file);
                  },
                }),
              ],
            }),
            jsxs('label', {
              style: styles.checkbox,
              title: zh.autoRotateHint,
              children: [
                jsx('input', {
                  type: 'checkbox',
                  checked: state?.autoRotate !== false,
                  disabled: busy !== undefined,
                  onChange: (event) =>
                    run('auto-rotate', {
                      action: 'set-auto-rotate',
                      enabled: event.target.checked === true,
                    }),
                }),
                jsxs('span', {
                  children: [
                    zh.autoRotate,
                    jsx('span', { style: styles.note, children: ` — ${zh.autoRotateHint}` }),
                  ],
                }),
              ],
            }),
            jsxs('label', {
              style: styles.checkbox,
              title: zh.autoRefreshHint,
              children: [
                jsx('input', {
                  type: 'checkbox',
                  checked: state?.autoRefresh === true,
                  disabled: busy !== undefined,
                  onChange: (event) =>
                    run('auto-refresh', {
                      action: 'set-auto-refresh',
                      enabled: event.target.checked === true,
                    }),
                }),
                jsxs('span', {
                  children: [
                    zh.autoRefresh,
                    jsx('span', { style: styles.note, children: ` — ${zh.autoRefreshHint}` }),
                  ],
                }),
              ],
            }),
            jsxs('label', {
              style: styles.checkbox,
              title: zh.checkinHint,
              children: [
                jsx('input', {
                  type: 'checkbox',
                  checked: checkinEnabled,
                  disabled: busy !== undefined,
                  onChange: (event) =>
                    run('set-checkin', {
                      action: 'set-checkin',
                      enabled: event.target.checked === true,
                    }),
                }),
                jsxs('span', {
                  children: [
                    zh.checkin,
                    jsx('span', {
                      style: styles.note,
                      children: ` — ${zh.checkinHint}${
                        typeof state?.checkin?.lastSweepAt === 'number'
                          ? `（上次 ${fmtClock(state.checkin.lastSweepAt)}）`
                          : ''
                      }`,
                    }),
                  ],
                }),
              ],
            }),
            error === undefined ? null : jsx('p', { style: styles.error, children: `${zh.fail}: ${error}` }),
            ok === undefined ? null : jsx('p', { style: styles.ok, children: ok }),
          ],
        });
      }

      /** The settings page card (Plugins → dsh-workbuddy-switcher → view). */
      function SwitcherPanel() {
        const view = useAccounts();
        const { state } = view;
        return jsxs('div', {
          style: styles.root,
          children: [
            jsx('p', { style: styles.intro, children: zh.intro }),
            jsxs('div', {
              style: styles.meta,
              children: [
                jsx('span', { style: styles.note, children: zh.dir }),
                jsx('span', { style: styles.dir, children: state?.dir ?? '—' }),
              ],
            }),
            jsx(Footer, { view }),
            jsx(AccountList, { view, compact: false }),
          ],
        });
      }

      /** The floating bottom-right launcher plus its popover. */
      function SwitcherFab() {
        const view = useAccounts();
        const [open, setOpen] = react.useState(false);
        const positionKey = 'dsh-workbuddy-switcher:fab-position';
        const [position, setPosition] = react.useState(() => {
          try {
            const saved = JSON.parse(localStorage.getItem(positionKey));
            if (Number.isFinite(saved?.right) && Number.isFinite(saved?.bottom)) {
              return { right: saved.right, bottom: saved.bottom };
            }
          } catch { /* Storage may be unavailable. */ }
          return { right: 20, bottom: 16 };
        });
        const buttonRef = react.useRef(null);
        const drag = react.useRef(null);
        const suppressClick = react.useRef(false);
        const clampPosition = (next) => {
          const rect = buttonRef.current?.getBoundingClientRect();
          return {
            right: Math.max(8, Math.min(next.right, window.innerWidth - (rect?.width ?? 0) - 8)),
            bottom: Math.max(8, Math.min(next.bottom, window.innerHeight - (rect?.height ?? 0) - 8)),
          };
        };
        react.useEffect(() => {
          const fit = () => setPosition((previous) => clampPosition(previous));
          fit();
          window.addEventListener('resize', fit);
          const observer = new ResizeObserver(fit);
          observer.observe(buttonRef.current);
          return () => {
            window.removeEventListener('resize', fit);
            observer.disconnect();
          };
        }, []);
        const savePosition = () => {
          try { localStorage.setItem(positionKey, JSON.stringify(position)); } catch { /* Best effort. */ }
        };
        react.useEffect(() => {
          if (!drag.current?.moved) savePosition();
        }, [position]);
        const finishDrag = (event) => {
          if (drag.current?.id !== event.pointerId) return;
          suppressClick.current = drag.current.moved;
          drag.current = null;
          savePosition();
        };
        const buttonHeight = buttonRef.current?.getBoundingClientRect().height ?? 36;
        const above = window.innerHeight - position.bottom - buttonHeight - 16;
        const below = position.bottom - 16;
        const panelPosition = {
          right: Math.max(20, Math.min(position.right, window.innerWidth - Math.min(420, window.innerWidth - 40) - 20)),
          ...(above >= below
            ? { bottom: position.bottom + buttonHeight + 8, maxHeight: Math.max(0, above) }
            : { bottom: 'auto', top: window.innerHeight - position.bottom + 8, maxHeight: Math.max(0, below) }),
        };
        const { state } = view;
        const selectedFile = state?.selectedFile ?? null;
        const selected = (state?.accounts ?? []).find((account) => account.file === selectedFile);

        const badge = selected === undefined ? zh.noActive : labelOf(selected);

        return jsxs(react.Fragment, {
          children: [
            jsx('button', {
              type: 'button',
              ref: buttonRef,
              style: { ...styles.fab, ...position, touchAction: 'none', userSelect: 'none', cursor: 'move', maxWidth: 'calc(100vw - 16px)', boxSizing: 'border-box' },
              title: `${zh.fabLabel}（可拖动）`,
              'aria-label': zh.fabLabel,
              'aria-expanded': open,
              onPointerDown: (event) => {
                if (!event.isPrimary || event.button !== 0) return;
                suppressClick.current = false;
                drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, ...position, moved: false };
                event.currentTarget.setPointerCapture(event.pointerId);
              },
              onPointerMove: (event) => {
                const start = drag.current;
                if (start?.id !== event.pointerId) return;
                const dx = event.clientX - start.x;
                const dy = event.clientY - start.y;
                if (!start.moved && Math.hypot(dx, dy) < 5) return;
                start.moved = true;
                setPosition(clampPosition({ right: start.right - dx, bottom: start.bottom - dy }));
              },
              onPointerUp: finishDrag,
              onPointerCancel: finishDrag,
              onLostPointerCapture: finishDrag,
              onClick: (event) => {
                if (suppressClick.current && event.detail !== 0) {
                  suppressClick.current = false;
                  return;
                }
                setOpen((previous) => !previous);
              },
              children: [
                jsx('span', { style: styles.fabDot }),
                jsx('span', { style: { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }, children: `WorkBuddy · ${badge}` }),
              ],
            }),
            open
              ? jsx('div', {
                  style: { ...styles.panel, ...styles.overlay, ...panelPosition },
                  role: 'dialog',
                  'aria-label': zh.fabLabel,
                  children: jsxs('div', {
                    style: { display: 'flex', flexDirection: 'column', gap: 10 },
                    children: [
                      jsxs('div', {
                        style: {
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 10,
                        },
                        children: [
                          jsx('strong', { children: zh.title }),
                          jsx('button', {
                            type: 'button',
                            style: styles.button,
                            onClick: () => setOpen(false),
                            children: zh.close,
                          }),
                        ],
                      }),
                      jsx(Footer, { view }),
                      jsx(AccountList, { view, compact: true }),
                    ],
                  }),
                })
              : null,
          ],
        });
      }

      function apply(ctx) {
        // The bundled bridge's own client half: the WorkBuddy settings card, the
        // model-visibility controls, and the probe/heartbeat wiring. It is
        // optional from this plugin's point of view — if the merged bundle was
        // not assembled (a bare source checkout, a unit test), the switcher UI
        // below still mounts on its own rather than failing with it.
        if (bridgeClient !== undefined && typeof bridgeClient.apply === 'function') {
          try {
            bridgeClient.apply(ctx);
          } catch (error) {
            console.error('dsh-workbuddy-switcher: bundled WorkBuddy UI failed to mount', error);
          }
        }

        // The settings-page card.
        //
        // LOCAL PATCH (upstream issue #4): the vendored bridge half already registers
        // this keyed slot as 'dsh-workbuddy-switcher' at the default priority 0.
        // DSH throws on a second entry with the same key and priority, which aborts
        // this client's apply(). Priority -1 shadows the bridge's legacy config page
        // (the lowest priority renders) so this SwitcherPanel is the page shown.
        ctx.slots.inject('plugins.bundle.config', () =>
          ctx.slots.register(
            { name: 'plugins.bundle.config', key: 'dsh-workbuddy-switcher', priority: -1 },
            SwitcherPanel,
          ),
        );
        // The always-available bottom-right launcher.
        ctx.slots.inject('shell.overlay', () =>
          ctx.slots.register(
            { name: 'shell.overlay', id: 'workbuddy-switcher-fab', order: 35 },
            SwitcherFab,
          ),
        );
        // Keep a handle on the Host-generation model catalog so a switch can
        // force every selector to rebuild — which also remounts the composer's
        // WorkBuddy control, and that remount is what re-reads the credit
        // balance for the account that was just selected.
        ctx.inject(['modelDirectories'], (scope) => {
          const catalog = scope.modelDirectories?.catalog;
          if (catalog === undefined) return;
          if (typeof catalog.resetGeneration === 'function') {
            refreshHostModelCatalog = () => catalog.resetGeneration();
            return;
          }
          if (typeof catalog.refresh === 'function') {
            refreshHostModelCatalog = () => catalog.refresh();
          }
        });
      }

      const name = 'dsh-workbuddy-switcher-client';
      // Union of both halves' service needs: `slots` for the switcher surfaces
      // and the bridge's own list for its settings card and model picker.
      const inject = [
        'slots',
        ...(bridgeClient !== undefined && Array.isArray(bridgeClient.inject) ? bridgeClient.inject : []),
      ];

      exports.name = name;
      exports.inject = inject;
      exports.apply = apply;
      return module.exports;
    },
  };

  // Register once, tolerating an id the loader already holds. See the comment above
  // LOADER_REGISTRATION for why a duplicate must not propagate.
  const MODULE_LOADER = typeof window === 'undefined' ? undefined : window.__ModuleLoader__;
  if (MODULE_LOADER !== undefined && MODULE_LOADER !== null && typeof MODULE_LOADER.load === 'function') {
    try {
      MODULE_LOADER.load(LOADER_REGISTRATION);
    } catch (error) {
      // Already registered (a previous generation of this bundle, or a host that
      // preloaded it). The factory is present, which is the state that matters;
      // swallowing here keeps any sibling registration in the same script intact.
      if (typeof console !== 'undefined' && console.debug) {
        console.debug('dsh-workbuddy-switcher: client module was already registered', error);
      }
    }
  }


})();
