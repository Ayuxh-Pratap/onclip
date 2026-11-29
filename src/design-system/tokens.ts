// GENERATED from DESIGN.md by scripts/build-tokens.mjs. Do not edit.
export const tokens = {
  "color": {
    "primary": "#00deba",
    "onPrimary": "#000000",
    "ground": "#262626",
    "panel": "#060606",
    "scrim": "rgb(0 0 0 / 0.85)",
    "black": "#000000",
    "border": "#494949",
    "hairline": "rgb(255 255 255 / 0.11)",
    "inverse": "#ffffff",
    "onInverse": "#000000",
    "surfaceCard": "#1f1f1f",
    "surfaceBubble": "#1a1a1a",
    "surfaceRaised": "#333333",
    "surfaceSketch": "#2a2a2a",
    "textPrimary": "#ffffff",
    "textSecondary": "#acacac",
    "textTertiary": "#929292",
    "textMuted": "#606060",
    "fillHover": "rgb(255 255 255 / 0.055)",
    "fillSelected": "rgb(255 255 255 / 0.11)",
    "fillPressed": "rgb(255 255 255 / 0.15)",
    "fillKey": "rgb(255 255 255 / 0.12)",
    "shadow": "rgb(0 0 0 / 0.5)",
    "danger": "#ff8ba7"
  },
  "text": {
    "body": {
      "size": 13,
      "lineHeight": 20,
      "weight": 400,
      "mono": false
    },
    "bodyStrong": {
      "size": 13,
      "lineHeight": 20,
      "weight": 500,
      "mono": false
    },
    "composer": {
      "size": 13,
      "lineHeight": 22,
      "weight": 400,
      "mono": false
    },
    "supporting": {
      "size": 12,
      "lineHeight": 20,
      "weight": 400,
      "mono": false
    },
    "row": {
      "size": 12,
      "lineHeight": 15,
      "weight": 400,
      "mono": false
    },
    "label": {
      "size": 12,
      "lineHeight": 15,
      "weight": 500,
      "mono": false
    },
    "hint": {
      "size": 12,
      "lineHeight": 18,
      "weight": 400,
      "mono": false
    },
    "caption": {
      "size": 10,
      "lineHeight": 12,
      "weight": 400,
      "mono": false
    },
    "key": {
      "size": 10,
      "lineHeight": 16,
      "weight": 500,
      "mono": false
    },
    "previewTitle": {
      "size": 14,
      "lineHeight": 17,
      "weight": 400,
      "mono": false
    },
    "code": {
      "size": 12,
      "lineHeight": 20,
      "weight": 400,
      "mono": true
    }
  },
  "space": {
    "1": 4,
    "2": 8,
    "3": 12,
    "4": 16,
    "6": 24,
    "13": 52,
    "unit": 4,
    "0-5": 2,
    "0-75": 3,
    "1-5": 6,
    "2-25": 9,
    "2-5": 10,
    "3-5": 14,
    "4-5": 18
  },
  "size": {
    "hairline": 0.5,
    "border": 1,
    "ring": 1.75,
    "rule": 2,
    "bar": 3,
    "dot": 6,
    "iconXs": 13,
    "iconSm": 14,
    "iconMd": 16,
    "iconLg": 18,
    "iconXl": 20,
    "controlSm": 24,
    "controlMd": 28,
    "controlLg": 32,
    "pill": 36,
    "run": 122,
    "handle": 16,
    "menu": 170,
    "usage": 218,
    "preview": 264,
    "previewArtWidth": 112,
    "previewArtHeight": 80,
    "previewRise": 6
  },
  "layout": {
    "rail": 60,
    "sidebar": 259,
    "sidebarMin": 200,
    "sidebarMax": 480,
    "chat": 307,
    "chatMin": 280,
    "chatMax": 800,
    "topBar": 36,
    "modeBand": 56,
    "panelHeader": 42,
    "projectHeader": 66.5,
    "sectionHeader": 44,
    "row": 31,
    "fitMargin": 48,
    "clearanceGap": 12,
    "sectionFloor": 72,
    "toolbarInset": 16,
    "pinTop": 8,
    "pinGap": 8,
    "pinRamp": 40,
    "frameTitleGap": 8,
    "previewSlide": 28,
    "previewBlur": 4,
    "pagesShare": 0.4,
    "bubbleShare": 0.93,
    "composerField": 80,
    "pinFade": 48,
    "zoomMin": 0.05,
    "zoomMax": 4,
    "zoomFitMax": 0.9,
    "frameTitleMinZoom": 0.18
  },
  "radius": {
    "xs": 2,
    "sm": 4,
    "md": 8,
    "lg": 18,
    "full": 9999
  },
  "shadow": {
    "float": "0 4px 10px 0 var(--color-shadow)",
    "dialog": "0 8px 20px 0 var(--color-shadow)"
  },
  "motion": {
    "stateChange": {
      "duration": 100,
      "delay": 0
    },
    "tooltipEnter": {
      "duration": 165,
      "delay": 200
    },
    "tooltipExit": {
      "duration": 100,
      "delay": 100
    },
    "tooltipWarm": {
      "duration": 0,
      "delay": 450
    },
    "surfaceEnter": {
      "duration": 165,
      "delay": 0
    },
    "surfaceExit": {
      "duration": 100,
      "delay": 0
    },
    "previewClose": {
      "duration": 0,
      "delay": 140
    },
    "previewReset": {
      "duration": 0,
      "delay": 600
    }
  },
  "spring": {
    "stiffness": 380,
    "damping": 34,
    "rest": 0.002
  },
  "opacity": {
    "disabled": 0.5,
    "hidden": 0
  },
  "layer": {
    "canvas": 0,
    "bandGround": 1,
    "band": 2,
    "panel": 3,
    "float": 4,
    "prompt": 2,
    "promptPinned": 1
  },
  "names": {
    "color": [
      "primary",
      "on-primary",
      "ground",
      "panel",
      "scrim",
      "black",
      "border",
      "hairline",
      "inverse",
      "on-inverse",
      "surface-card",
      "surface-bubble",
      "surface-raised",
      "surface-sketch",
      "text-primary",
      "text-secondary",
      "text-tertiary",
      "text-muted",
      "fill-hover",
      "fill-selected",
      "fill-pressed",
      "fill-key",
      "shadow",
      "danger"
    ],
    "text": [
      "body",
      "body-strong",
      "composer",
      "supporting",
      "row",
      "label",
      "hint",
      "caption",
      "key",
      "preview-title",
      "code"
    ],
    "radius": [
      "xs",
      "sm",
      "md",
      "lg",
      "full"
    ],
    "spacing": [
      "0",
      "1",
      "2",
      "3",
      "4",
      "6",
      "13",
      "unit",
      "0-5",
      "0-75",
      "1-5",
      "2-25",
      "2-5",
      "3-5",
      "4-5",
      "hairline",
      "border",
      "ring",
      "rule",
      "bar",
      "dot",
      "icon-xs",
      "icon-sm",
      "icon-md",
      "icon-lg",
      "icon-xl",
      "control-sm",
      "control-md",
      "control-lg",
      "pill",
      "run",
      "handle",
      "menu",
      "usage",
      "preview",
      "preview-art-width",
      "preview-art-height",
      "preview-rise",
      "rail",
      "sidebar",
      "sidebar-min",
      "sidebar-max",
      "chat",
      "chat-min",
      "chat-max",
      "top-bar",
      "mode-band",
      "panel-header",
      "project-header",
      "section-header",
      "row",
      "fit-margin",
      "clearance-gap",
      "section-floor",
      "toolbar-inset",
      "pin-top",
      "pin-gap",
      "pin-ramp",
      "frame-title-gap",
      "preview-slide",
      "preview-blur",
      "composer-field",
      "pin-fade"
    ],
    "shadow": [
      "float",
      "dialog"
    ]
  },
  "scale": {
    "pop": 0.95
  },
  "stroke": {
    "icon": 1.5
  }
} as const;

export type Tokens = typeof tokens;
