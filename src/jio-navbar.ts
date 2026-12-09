import {LitElement, html, nothing, TemplateResult} from 'lit';
import {customElement, property, query, state} from 'lit/decorators.js';
import {msg, localized} from '@lit/localize';

import './jio-locale';
import './jio-searchbox';
import {relOrAbsoluteLink} from './jio-navbar-link';
import type {Searchbox} from './jio-searchbox';

import globalStyles from './global.css';
import styles from './jio-navbar.css';

export type NavbarItemLink = {
  label: TemplateResult | string;
  link: string;
  title?: string;
};

export type Theme = 'dark' | 'light' | 'auto';

/**
 * The Jenkins site header: logo on the left, a handful of links and search on the right.
 *
 * It's fixed to the top of the page, and a blurred backdrop fades in once the page scrolls.
 * Pages can move it down with `top` (for example to sit inside an inset layout) and set
 * `--jio-navbar-backdrop-overhang` to the same value so the backdrop still reaches the top edge.
 */
@localized()
@customElement('jio-navbar')
export class Navbar extends LitElement {
  static override styles = [globalStyles, styles];

  /**
   * Eg plugins.jenkins.io
   */
  @property()
  property = 'https://www.jenkins.io';

  /**
   * Show the search button
   */
  @property({type: Boolean})
  showSearchBox: Boolean = false;

  @property()
  locationPathname: string = location.pathname;

  /**
   * Hide the logo until the page scrolls, for pages whose hero already shows it
   */
  @property({type: Boolean})
  revealLogoOnScroll: Boolean = false;

  /**
   * Leave the header see-through at the top of the page, fading its backdrop in as the page
   * scrolls, for pages whose hero sits behind it. Otherwise the backdrop always shows.
   */
  @property({type: Boolean})
  transparentAtTop: Boolean = false;

  /**
   * Whether the page has scrolled far enough to show the logo, with revealLogoOnScroll
   */
  @state()
  private logoRevealed = false;

  /**
   * Whether the links menu is open, on narrow screens where the links are folded away
   */
  @state()
  private menuOpen = false;

  private onKeydown = (event: KeyboardEvent) => {
    if (event.key === 'Escape' && this.menuOpen) {
      this.menuOpen = false;
      this.renderRoot.querySelector<HTMLElement>('.navbar-menu-toggle')?.focus();
    }
  };

  private onScroll = () => {
    // Show the logo once the page is about half a screen down, by which point the hero's is leaving
    this.logoRevealed = window.scrollY > window.innerHeight / 2;
  };

  override connectedCallback() {
    super.connectedCallback();
    window.addEventListener('scroll', this.onScroll, {passive: true});
    window.addEventListener('keydown', this.onKeydown);
    this.onScroll();
  }

  override disconnectedCallback() {
    window.removeEventListener('scroll', this.onScroll);
    window.removeEventListener('keydown', this.onKeydown);
    super.disconnectedCallback();
  }

  /**
   * Header theme (light/dark/auto). Colours follow the page's --color and --background.
   */
  @property()
  theme = 'auto';

  @query('jio-searchbox')
  private searchbox?: Searchbox;

  override render() {
    const menuItems: Array<NavbarItemLink> = [
      {label: msg('Docs'), link: '/doc/'},
      {label: msg('Plugins'), link: 'https://plugins.jenkins.io/'},
      {label: msg('Blog'), link: '/blog/'},
      {label: msg('Contribute'), link: '/participate/'},
      {label: msg('Download'), link: '/download/'},
    ];
    const logo = relOrAbsoluteLink('/images/logos/jenkins/jenkins.svg', this.property, '').href;
    const home = relOrAbsoluteLink('/', this.property, '').href;

    return html`
      <nav class="navbar ${this.revealLogoOnScroll && !this.logoRevealed ? 'navbar--logo-hidden' : ''} ${this.transparentAtTop ? 'navbar--transparent-at-top' : ''} ${this.menuOpen ? 'navbar--menu-open' : ''}" data-theme=${this.theme}>
        <div class="navbar-backdrop" aria-hidden="true"></div>
        <span class="navbar-brand">
          <slot name="brand">
            <a href=${home}>
              <img src=${logo} alt="" />
              Jenkins
            </a>
          </slot>
        </span>
        <div class="navbar-links">
          <div class="navbar-menu" id="navbar-menu" @click=${this._closeMenuOnLink}>
            ${menuItems.map(item => this.renderLink(item))}
            <slot name="rightMenuItems"></slot>
          </div>
          ${this.showSearchBox ? html`
            <button
              type="button"
              class="navbar-search"
              aria-label=${msg('Search')}
              @click=${this._openSearch}>
              <ion-icon name="search-outline" aria-hidden="true"></ion-icon>
            </button>
            <jio-searchbox></jio-searchbox>
          ` : nothing}
          <button
            type="button"
            class="navbar-menu-toggle"
            aria-label=${msg('Menu')}
            aria-controls="navbar-menu"
            aria-expanded=${this.menuOpen ? 'true' : 'false'}
            @click=${() => (this.menuOpen = !this.menuOpen)}>
            <ion-icon name=${this.menuOpen ? 'close-outline' : 'menu-outline'} aria-hidden="true"></ion-icon>
          </button>
        </div>
      </nav>
    `;
  }

  renderLink(item: NavbarItemLink) {
    const {href} = relOrAbsoluteLink(item.link, this.property, this.locationPathname);
    // Links on this site come back relative. Each one is a section, so it's current anywhere inside
    // it: Docs on /doc/book/…, Blog on a post, and Plugins anywhere on the plugins site.
    const isActive = href.startsWith('/') && this.locationPathname.startsWith(new URL(href, 'https://x').pathname);
    return html`<a
      href=${href}
      title=${item.title ?? nothing}
      aria-current=${isActive ? 'page' : nothing}>${item.label}</a>`;
  }

  /**
   * The search button opens the DocSearch dialog that jio-searchbox sets up
   */
  private _closeMenuOnLink(event: Event) {
    if ((event.target as HTMLElement).closest('a')) {
      this.menuOpen = false;
    }
  }

  private _openSearch() {
    const button = this.searchbox?.renderRoot.querySelector<HTMLElement>('.DocSearch-Button');
    button?.click();
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'jio-navbar': Navbar;
  }
}
