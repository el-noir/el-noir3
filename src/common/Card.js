// @ts-check

import { encodeHTML } from "./html.js";
import { flexLayout } from "./render.js";

const PINE_MARGIN = 16;

const PINE_CSS = `
          * {
            font-family: Tahoma, Verdana, "Segoe UI", system-ui, -apple-system, Roboto, Helvetica, Arial, sans-serif !important;
          }
          .header { fill: #142017; font-weight: 800; }
          .stat { fill: #1F8A4C; font-weight: 650; }
          .stat[data-testid] { fill: #1F2A23; font-weight: 850; }
          .icon { fill: #6D28D9; opacity: 0.92; }
          .lang-name { fill: #2E3C33; }
          .rank-text, .rank-grade-text { fill: #142017; font-weight: 900; }
          .rank-circle-rim { stroke: #B69B78; opacity: 0.45; }
          .rank-circle { stroke: url(#pine-accent); opacity: 1; }
`;

class Card {
  /**
   * Creates a new card instance.
   *
   * @param {object} args Card arguments.
   * @param {number=} args.width Card width.
   * @param {number=} args.height Card height.
   * @param {number=} args.border_radius Card border radius.
   * @param {string=} args.card_style Card decoration style (`pine` or default).
   * @param {string=} args.customTitle Card custom title.
   * @param {string=} args.defaultTitle Card default title.
   * @param {string=} args.titlePrefixIcon Card title prefix icon.
   * @param {object} [args.colors={}] Card colors arguments.
   * @param {string=} args.colors.titleColor Card title color.
   * @param {string=} args.colors.textColor Card text color.
   * @param {string=} args.colors.iconColor Card icon color.
   * @param {string|string[]=} args.colors.bgColor Card background color.
   * @param {string=} args.colors.borderColor Card border color.
   */
  constructor({
    width = 100,
    height = 100,
    border_radius = 4.5,
    card_style,
    colors = {},
    customTitle,
    defaultTitle = "",
    titlePrefixIcon,
  }) {
    this.width = width;
    this.height = height;

    this.hideBorder = false;
    this.hideTitle = false;

    this.border_radius = border_radius;
    this.cardStyle = card_style;

    // returns theme based colors with proper overrides and defaults
    this.colors = colors;
    this.title =
      customTitle === undefined
        ? encodeHTML(defaultTitle)
        : encodeHTML(customTitle);

    this.css = "";

    this.paddingX = 25;
    this.paddingY = 35;
    this.titlePrefixIcon = titlePrefixIcon;
    this.animations = true;
    this.a11yTitle = "";
    this.a11yDesc = "";
  }

  /**
   * @returns {void}
   */
  disableAnimations() {
    this.animations = false;
  }

  /**
   * @param {Object} props The props object.
   * @param {string} props.title Accessibility title.
   * @param {string} props.desc Accessibility description.
   * @returns {void}
   */
  setAccessibilityLabel({ title, desc }) {
    this.a11yTitle = title;
    this.a11yDesc = desc;
  }

  /**
   * @param {string} value The CSS to add to the card.
   * @returns {void}
   */
  setCSS(value) {
    this.css = value;
  }

  /**
   * @param {boolean} value Whether to hide the border or not.
   * @returns {void}
   */
  setHideBorder(value) {
    this.hideBorder = value;
  }

  /**
   * @param {boolean} value Whether to hide the title or not.
   * @returns {void}
   */
  setHideTitle(value) {
    this.hideTitle = value;
    if (value) {
      this.height -= 30;
    }
  }

  /**
   * @param {string} text The title to set.
   * @returns {void}
   */
  setTitle(text) {
    this.title = text;
  }

  /**
   * @returns {string} The rendered card title.
   */
  renderTitle() {
    const titleText = `
      <text
        x="0"
        y="0"
        class="header"
        data-testid="header"
      >${this.title}</text>
    `;

    const prefixIcon = `
      <svg
        class="icon"
        x="0"
        y="-13"
        viewBox="0 0 16 16"
        version="1.1"
        width="16"
        height="16"
      >
        ${this.titlePrefixIcon}
      </svg>
    `;
    return `
      <g
        data-testid="card-title"
        transform="translate(${this.paddingX}, ${this.paddingY})"
      >
        ${flexLayout({
          items: [this.titlePrefixIcon ? prefixIcon : "", titleText],
          gap: 25,
        }).join("")}
      </g>
    `;
  }

  /**
   * @returns {string} The rendered card gradient.
   */
  renderGradient() {
    if (typeof this.colors.bgColor !== "object") {
      return "";
    }

    const gradients = this.colors.bgColor.slice(1);
    return typeof this.colors.bgColor === "object"
      ? `
        <defs>
          <linearGradient
            id="gradient"
            gradientTransform="rotate(${this.colors.bgColor[0]})"
            gradientUnits="userSpaceOnUse"
          >
            ${gradients.map((grad, index) => {
              let offset = (index * 100) / (gradients.length - 1);
              return `<stop offset="${offset}%" stop-color="#${grad}" />`;
            })}
          </linearGradient>
        </defs>
        `
      : "";
  }

  /**
   * @returns {string} The pine style definitions: background, accent gradient, shadow and clip path.
   */
  renderPineDefs() {
    return `
        <defs>
          <linearGradient id="pine-bg" x1="0" y1="0" x2="${this.width}" y2="${this.height}" gradientUnits="userSpaceOnUse">
            <stop stop-color="#F2FBF4" />
            <stop offset="1" stop-color="#EFE6D7" />
          </linearGradient>
          <linearGradient id="pine-accent" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stop-color="#1F8A4C" />
            <stop offset="0.5" stop-color="#6D28D9" />
            <stop offset="1" stop-color="#9A7B4F" />
          </linearGradient>
          <filter id="pine-shadow" x="-10%" y="-10%" width="120%" height="130%">
            <feDropShadow dx="0" dy="5" stdDeviation="6" flood-color="#000000" flood-opacity="0.12" />
          </filter>
          <clipPath id="pine-clip">
            <rect x="0.5" y="0.5" rx="${this.border_radius}" width="${this.width - 1}" height="${this.height - 1}" />
          </clipPath>
        </defs>
        `;
  }

  /**
   * @returns {string} The translucent diagonal accent band of the pine style.
   */
  renderPineBand() {
    const w = this.width;
    const h = this.height;
    return `
        <path d="M${w * 0.66} 0 L${w * 0.86} 0 L${w * 0.96} ${h} L${w * 0.76} ${h} Z" fill="url(#pine-accent)" opacity="0.08" clip-path="url(#pine-clip)" />
        `;
  }

  /**
   * Retrieves css animations for a card.
   *
   * @returns {string} Animation css.
   */
  getAnimations = () => {
    return `
      /* Animations */
      @keyframes scaleInAnimation {
        from {
          transform: translate(-5px, 5px) scale(0);
        }
        to {
          transform: translate(-5px, 5px) scale(1);
        }
      }
      @keyframes fadeInAnimation {
        from {
          opacity: 0;
        }
        to {
          opacity: 1;
        }
      }
    `;
  };

  /**
   * @param {string} body The inner body of the card.
   * @returns {string} The rendered card.
   */
  render(body) {
    const pine = this.cardStyle === "pine";
    const margin = pine ? PINE_MARGIN : 0;
    return `
      <svg
        width="${this.width + margin * 2}"
        height="${this.height + margin * 2}"
        viewBox="0 0 ${this.width + margin * 2} ${this.height + margin * 2}"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-labelledby="descId"
      >
        <title id="titleId">${this.a11yTitle}</title>
        <desc id="descId">${this.a11yDesc}</desc>
        <style>
          .header {
            font: 600 18px 'Segoe UI', Ubuntu, Sans-Serif;
            fill: ${this.colors.titleColor};
            animation: fadeInAnimation 0.8s ease-in-out forwards;
          }
          @supports(-moz-appearance: auto) {
            /* Selector detects Firefox */
            .header { font-size: 15.5px; }
          }
          ${this.css}${pine ? PINE_CSS : ""}

          ${process.env.NODE_ENV === "test" ? "" : this.getAnimations()}
          ${
            this.animations === false
              ? `* { animation-duration: 0s !important; animation-delay: 0s !important; }`
              : ""
          }
        </style>
${pine ? `<g transform="translate(${margin}, ${margin})">` : ""}
        ${this.renderGradient()}${pine ? this.renderPineDefs() : ""}

        <rect
          data-testid="card-bg"
          x="0.5"
          y="0.5"
          rx="${this.border_radius}"
          height="${pine ? this.height - 1 : "99%"}"
          stroke="${pine ? "#B69B78" : this.colors.borderColor}"
          width="${this.width - 1}"
          fill="${
            pine
              ? "url(#pine-bg)"
              : typeof this.colors.bgColor === "object"
                ? "url(#gradient)"
                : this.colors.bgColor
          }"
          stroke-opacity="${this.hideBorder ? 0 : 1}"${pine ? ` filter="url(#pine-shadow)"` : ""}
        />${pine ? this.renderPineBand() : ""}

        ${this.hideTitle ? "" : this.renderTitle()}

        <g
          data-testid="main-card-body"
          transform="translate(0, ${
            this.hideTitle ? this.paddingX : this.paddingY + 20
          })"
        >
          ${body}
        </g>
      ${pine ? "</g>" : ""}</svg>
    `;
  }
}

export { Card };
export default Card;
