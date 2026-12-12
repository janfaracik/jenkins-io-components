import {LitElement, html, nothing, TemplateResult} from 'lit';
import {customElement, property, query, state} from 'lit/decorators.js';
import {msg, localized} from '@lit/localize';

import './jio-locale';
import './jio-searchbox';
import {relOrAbsoluteLink} from './jio-navbar-link';
import type {Searchbox} from './jio-searchbox';

import globalStyles from './global.css';
import styles from './jio-navbar.css';

export type NavbarSubLink = {
  label: TemplateResult | string;
  link: string;
  description?: TemplateResult | string;
  /** An ionicon name */
  icon?: string;
  /** Draw a dividing line before this sublink */
  separator?: boolean;
};

export type NavbarItemLink = {
  label: TemplateResult | string;
  link: string;
  title?: string;
  /** Shown in a panel under the link on hover */
  children?: Array<NavbarSubLink>;
};

export type Theme = 'dark' | 'light' | 'auto';

/**
 * The Jenkins site header: logo on the left, a handful of links and search on the right.
 *
 * It sticks to the top of the page, holding its own space in the layout unless transparentAtTop is set.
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

  /**
   * Which link's sublinks panel is open, or -1
   */
  @state()
  private openIndex = -1;

  /**
   * The last link whose panel opened, so its sublinks stay put while the panel fades out
   */
  private shownIndex = -1;

  private closeTimer?: number;

  /**
   * The link or button the pointer (or keyboard focus) is on, which the sliding pill moves to
   */
  private pillHover?: HTMLElement;

  private onResize = () => this._placePill();

  private onKeydown = (event: KeyboardEvent) => {
    if (event.key === 'Escape' && this.openIndex !== -1) {
      const index = this.openIndex;
      this.openIndex = -1;
      // Escape from inside the panel goes back to the link it belongs to
      if (this.renderRoot.querySelector('.navbar-dropdown')?.contains((this.renderRoot as ShadowRoot).activeElement)) {
        this.renderRoot.querySelector<HTMLElement>(`[data-dropdown-index="${index}"]`)?.focus();
      }
      return;
    }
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
    window.addEventListener('resize', this.onResize);
    this.onScroll();
  }

  override disconnectedCallback() {
    window.removeEventListener('scroll', this.onScroll);
    window.removeEventListener('keydown', this.onKeydown);
    window.removeEventListener('resize', this.onResize);
    window.clearTimeout(this.closeTimer);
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
    const menuItems = this.menuItems();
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
        <div class="navbar-links" @mouseleave=${this._pillLeave}>
          <span class="navbar-pill" aria-hidden="true"></span>
          <div
            class="navbar-menu"
            id="navbar-menu"
            @click=${this._closeMenuOnLink}
            @mouseleave=${this._scheduleClose}>
            ${menuItems.map((item, index) => this.renderLink(item, index))}
            <slot name="rightMenuItems"></slot>
          </div>
          ${this.showSearchBox ? html`
            <button
              type="button"
              class="navbar-search"
              @mouseenter=${this._pillTo}
              @focus=${this._pillTo}
              @blur=${this._pillLeave}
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
        ${this.renderDropdown(menuItems)}
      </nav>
    `;
  }

  private menuItems(): Array<NavbarItemLink> {
    return [
      {
        label: msg('Docs'),
        link: '/doc/',
        children: [
          {label: msg('User handbook'), link: '/doc/book/', icon: 'book-outline', description: msg('Install, use, and manage Jenkins')},
          {label: msg('Pipeline'), link: '/doc/book/pipeline/', icon: 'git-branch-outline', description: msg('Model your delivery as code')},
          {label: msg('Tutorials'), link: '/doc/tutorials/', icon: 'school-outline', description: msg('Step-by-step guides for common tasks')},
          {label: msg('Developer guide'), link: '/doc/developer/', icon: 'code-slash-outline', description: msg('Extend Jenkins with plugins')},
        ],
      },
      {
        label: msg('Plugins'),
        link: 'https://plugins.jenkins.io/',
        children: [
          {label: msg('Browse plugins'), link: 'https://plugins.jenkins.io/', icon: 'extension-puzzle-outline', description: msg('Over 1,800 community plugins')},
          {label: msg('Write a plugin'), link: '/doc/developer/tutorial/', separator: true, icon: 'construct-outline', description: msg('Build your first plugin')},
          {label: msg('Security advisories'), link: '/security/advisories/', icon: 'shield-checkmark-outline', description: msg('Vulnerabilities and their fixes')},
        ],
      },
      {
        label: msg('Blog'),
        link: '/blog/',
        children: [
          {label: msg('Latest posts'), link: '/blog/', icon: 'newspaper-outline', description: msg('News, releases, and stories')},
          {label: msg('Events'), link: '/events/', icon: 'calendar-outline', description: msg('Meetups, conferences, and webinars')},
          {label: msg('User stories'), link: 'https://stories.jenkins.io/', icon: 'chatbubbles-outline', description: msg('How teams use Jenkins')},
        ],
      },
      {
        label: msg('Contribute'),
        link: '/participate/',
        children: [
          {label: msg('Get involved'), link: '/participate/', icon: 'people-outline', description: msg('Ways to join the community')},
          {label: msg('Code'), link: '/participate/code/', icon: 'git-pull-request-outline', description: msg('Fix bugs and build features')},
          {label: msg('Documentation'), link: '/participate/document/', icon: 'document-text-outline', description: msg('Improve these docs')},
          {label: msg('Help others'), link: '/participate/help/', icon: 'help-buoy-outline', description: msg('Answer questions from users')},
          {label: msg('Google Summer of Code'), link: '/projects/gsoc/', icon: 'sunny-outline', description: msg('Mentored projects for students')},
          {label: msg('Donate'), link: '/donate/', icon: 'heart-outline', description: msg('Support the project')},
        ],
      },
      {label: msg('Download'), link: '/download/'},
    ];
  }

  renderLink(item: NavbarItemLink, index: number) {
    const {href} = relOrAbsoluteLink(item.link, this.property, this.locationPathname);
    // Links on this site come back relative. Each one is a section, so it's current anywhere inside
    // it: Docs on /doc/book/…, Blog on a post, and Plugins anywhere on the plugins site.
    const isActive = href.startsWith('/') && this.locationPathname.startsWith(new URL(href, 'https://x').pathname);
    const hasChildren = !!item.children?.length;
    return html`<a
      href=${href}
      title=${item.title ?? nothing}
      class=${this.openIndex === index ? 'navbar-link--open' : nothing}
      data-dropdown-index=${hasChildren ? index : nothing}
      aria-expanded=${hasChildren ? (this.openIndex === index ? 'true' : 'false') : nothing}
      aria-current=${isActive ? 'page' : nothing}
      @mouseenter=${(event: Event) => {
        this._pillTo(event);
        hasChildren ? this._open(index) : this._close();
      }}
      @focus=${this._pillTo}
      @blur=${this._pillLeave}
      @keydown=${(event: KeyboardEvent) => hasChildren && this._linkKeydown(event, index)}>${item.label}</a>`;
  }

  /**
   * One panel shared by every link. Each link's sublinks are a section inside it; the panel moves
   * and resizes to fit the open one, and the sections slide in from the side the pointer came from.
   */
  renderDropdown(menuItems: Array<NavbarItemLink>) {
    const shown = this.openIndex === -1 ? this.shownIndex : this.openIndex;
    return html`
      <div
        class="navbar-dropdown ${this.openIndex === -1 ? '' : 'navbar-dropdown--open'}"
        @mouseenter=${this._cancelClose}
        @mouseleave=${this._scheduleClose}
        @focusout=${this._dropdownFocusout}
        @keydown=${this._dropdownKeydown}>
        <div class="navbar-dropdown-panel">
          ${menuItems.map((item, index) => {
            if (!item.children?.length) {
              return nothing;
            }
            const position = index < shown ? 'before' : index > shown ? 'after' : 'current';
            return html`
              <ul
                class="navbar-dropdown-section ${item.children.length > 3 ? 'navbar-dropdown-section--grid' : ''}"
                data-index=${index}
                data-position=${position}
                aria-label=${typeof item.label === 'string' ? item.label : nothing}
                ?inert=${index !== this.openIndex}>
                ${item.children.map(child => html`
                  ${child.separator ? html`<li class="navbar-dropdown-separator" role="separator"></li>` : nothing}
                  <li>
                    <a href=${relOrAbsoluteLink(child.link, this.property, this.locationPathname).href} @click=${this._close}>
                      ${child.icon ? html`<span class="navbar-dropdown-icon"><ion-icon name=${child.icon} aria-hidden="true"></ion-icon></span>` : nothing}
                      <span class="navbar-dropdown-label">${child.label}</span>
                      ${child.description ? html`<span class="navbar-dropdown-description">${child.description}</span>` : nothing}
                    </a>
                  </li>
                `)}
              </ul>
            `;
          })}
        </div>
      </div>
    `;
  }

  protected override firstUpdated() {
    // The links' widths depend on the web font, so place the pill again once it's in
    document.fonts?.ready.then(() => this._placePill());
  }

  protected override updated() {
    this._placePill();
    if (this.openIndex === -1) {
      return;
    }

    const nav = this.renderRoot.querySelector<HTMLElement>('.navbar');
    const dropdown = this.renderRoot.querySelector<HTMLElement>('.navbar-dropdown');
    const section = this.renderRoot.querySelector<HTMLElement>(`.navbar-dropdown-section[data-index="${this.openIndex}"]`);
    const link = this.renderRoot.querySelector<HTMLElement>(`[data-dropdown-index="${this.openIndex}"]`);
    if (!nav || !dropdown || !section || !link) {
      return;
    }

    // Centre the panel under the link, keeping it inside the header
    const navBox = nav.getBoundingClientRect();
    const linkBox = link.getBoundingClientRect();
    const width = section.offsetWidth;
    const height = section.offsetHeight;
    const centre = linkBox.left + linkBox.width / 2 - navBox.left;
    const x = Math.max(0, Math.min(centre - width / 2, navBox.width - width));

    const opening = !dropdown.classList.contains('navbar-dropdown--placed');
    if (opening) {
      // Opening from closed: jump straight to the spot, then fade in, rather than sliding from the last one
      dropdown.classList.add('navbar-dropdown--instant');
    }
    dropdown.style.setProperty('--navbar-dropdown-x', `${x}px`);
    dropdown.style.setProperty('--navbar-dropdown-width', `${width}px`);
    dropdown.style.setProperty('--navbar-dropdown-height', `${height}px`);
    dropdown.style.setProperty('--navbar-dropdown-origin', `${centre - x}px`);
    if (opening) {
      dropdown.getBoundingClientRect();
      dropdown.classList.remove('navbar-dropdown--instant');
      dropdown.classList.add('navbar-dropdown--placed');
    }
  }

  private _pillTo(event: Event) {
    this.pillHover = event.currentTarget as HTMLElement;
    this._placePill();
  }

  private _pillLeave() {
    this.pillHover = undefined;
    this._placePill();
  }

  /**
   * One pill sits behind the links and slides to the one under the pointer. With none hovered it
   * rests on the link whose menu is open, or else the current page's link, or fades out.
   */
  private _placePill() {
    const links = this.renderRoot.querySelector<HTMLElement>('.navbar-links');
    const pill = this.renderRoot.querySelector<HTMLElement>('.navbar-pill');
    if (!links || !pill) {
      return;
    }

    const target =
      this.pillHover ??
      (this.openIndex === -1 ? null : links.querySelector<HTMLElement>(`[data-dropdown-index="${this.openIndex}"]`)) ??
      links.querySelector<HTMLElement>('.navbar-menu > a[aria-current="page"]');
    // Hidden when there's nothing to sit on, or the links are folded into the narrow-screen menu
    if (!target || getComputedStyle(pill).display === 'none' || !target.offsetWidth) {
      pill.classList.remove('navbar-pill--shown');
      return;
    }

    const linksBox = links.getBoundingClientRect();
    const targetBox = target.getBoundingClientRect();
    const appearing = !pill.classList.contains('navbar-pill--shown');
    if (appearing) {
      // Appear where it's needed and grow in, rather than sliding over from where it last was
      pill.classList.add('navbar-pill--instant');
    }
    pill.style.setProperty('--navbar-pill-x', `${targetBox.left - linksBox.left}px`);
    pill.style.setProperty('--navbar-pill-width', `${targetBox.width}px`);
    if (appearing) {
      pill.getBoundingClientRect();
      pill.classList.remove('navbar-pill--instant');
    }
    pill.classList.add('navbar-pill--shown');
  }

  private _open(index: number) {
    window.clearTimeout(this.closeTimer);
    if (this.openIndex === -1) {
      // Forget the old spot so the panel doesn't slide over from where it last closed
      this.renderRoot.querySelector('.navbar-dropdown')?.classList.remove('navbar-dropdown--placed');
    }
    this.openIndex = index;
    this.shownIndex = index;
  }

  private _close() {
    window.clearTimeout(this.closeTimer);
    this.openIndex = -1;
  }

  /**
   * A short delay lets the pointer cross the gap between a link and its panel
   */
  private _scheduleClose() {
    window.clearTimeout(this.closeTimer);
    this.closeTimer = window.setTimeout(() => (this.openIndex = -1), 150);
  }

  private _cancelClose() {
    window.clearTimeout(this.closeTimer);
  }

  /**
   * The down arrow on a link with sublinks opens its panel and moves into it
   */
  private async _linkKeydown(event: KeyboardEvent, index: number) {
    if (event.key !== 'ArrowDown') {
      return;
    }
    event.preventDefault();
    this._open(index);
    await this.updateComplete;
    this.renderRoot.querySelector<HTMLElement>(`.navbar-dropdown-section[data-index="${index}"] a`)?.focus();
  }

  /**
   * Up and down arrows move between the open panel's sublinks
   */
  private _dropdownKeydown(event: KeyboardEvent) {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') {
      return;
    }
    const links = [...this.renderRoot.querySelectorAll<HTMLElement>(`.navbar-dropdown-section[data-index="${this.openIndex}"] a`)];
    const current = links.indexOf((this.renderRoot as ShadowRoot).activeElement as HTMLElement);
    const next = links[current + (event.key === 'ArrowDown' ? 1 : -1)];
    if (next) {
      event.preventDefault();
      next.focus();
    }
  }

  private _dropdownFocusout(event: FocusEvent) {
    const next = event.relatedTarget as Node | null;
    if (!next || !this.renderRoot.querySelector('.navbar-dropdown')?.contains(next)) {
      this._close();
    }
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
