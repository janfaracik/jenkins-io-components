import {LitElement, html, nothing, TemplateResult} from 'lit';
import {customElement, property, query} from 'lit/decorators.js';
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
      <nav class="navbar" data-theme=${this.theme}>
        <span class="navbar-brand">
          <slot name="brand">
            <a href=${home}>
              <img src=${logo} alt="" />
              Jenkins
            </a>
          </slot>
        </span>
        <div class="navbar-links">
          ${menuItems.map(item => this.renderLink(item))}
          <slot name="rightMenuItems"></slot>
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
        </div>
      </nav>
    `;
  }

  renderLink(item: NavbarItemLink) {
    const {isActive, href} = relOrAbsoluteLink(item.link, this.property, this.locationPathname);
    return html`<a
      href=${href}
      title=${item.title ?? nothing}
      aria-current=${isActive ? 'page' : nothing}>${item.label}</a>`;
  }

  /**
   * The search button opens the DocSearch dialog that jio-searchbox sets up
   */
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
