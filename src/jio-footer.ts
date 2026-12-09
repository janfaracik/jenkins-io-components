import {LitElement, html, nothing, TemplateResult} from 'lit';
import {ifDefined} from 'lit/directives/if-defined.js';
import {customElement, property} from 'lit/decorators.js';
import {msg, localized} from '@lit/localize';

import {relOrAbsoluteLink} from './jio-navbar-link';

import './jio-improve-this-page';
import './jio-report-a-problem';
import './jio-report-infra-issue';

import globalStyles from './global.css';
import componentStyles from './jio-footer.css';

const licenseHtmls = {
   'cc-sa': html`
     ${msg('Content licensed under')}
     <a href="https://creativecommons.org/licenses/by-sa/4.0/">${msg('CC BY-SA 4.0')}</a>.`
} as Record<string, TemplateResult>;

type FooterLink = {label: string; link: string};

/**
 * Standard jenkins.io footer
 */
@localized()
@customElement('jio-footer')
export class Footer extends LitElement {
   static override styles = [globalStyles, componentStyles];

   @property()
   license = 'cc-sa';

   @property()
   property = 'https://www.jenkins.io';
   /**
    * Github source path relative to $githubRepo
    */
   @property()
   sourcePath = '';

   /**
    * Github repo
    */
   @property()
   githubRepo = '';

   /**
    * Github branch
    */
   @property()
   githubBranch = 'master';

   /**
    * GitHub issue template filename
    */
   @property({type: String})
   reportAProblemTemplate = '';

   /**
   * GitHub issue template field to fill
   */
   @property({type: String})
   reportAProblemTemplateField = 'problem';

   /**
   * List of label(s) to add to the issue (comma separated)
   */
   @property({type: String})
   reportAProblemLabels = 'bug';

   @property({ type: Boolean })
   skipReportIssue = true;

   private isADownloadsPage() {
     const sourcePath = this.sourcePath ?? '';
     this.skipReportIssue = !(sourcePath.includes('/download/') || sourcePath.includes('/download/mirrors/'));
   }

   override render() {
      this.isADownloadsPage();
      const link = (href: string) => relOrAbsoluteLink(href, this.property).href;
      const columns: Array<{title: string; links: Array<FooterLink>}> = [
         {title: msg('Resources'), links: [
            {label: msg('Downloads'), link: '/download/'},
            {label: msg('Blog'), link: '/blog/'},
            {label: msg('Documentation'), link: '/doc/'},
            {label: msg('Plugins'), link: 'https://plugins.jenkins.io/'},
            {label: msg('Security'), link: '/security/'},
            {label: msg('Contributing'), link: '/participate/'},
         ]},
         {title: msg('Project'), links: [
            {label: msg('Structure and governance'), link: '/project/'},
            {label: msg('Issue tracker'), link: 'https://issues.jenkins.io'},
            {label: msg('Roadmap'), link: '/project/roadmap/'},
            {label: msg('GitHub'), link: 'https://github.com/jenkinsci'},
            {label: msg('Jenkins on Jenkins'), link: 'https://ci.jenkins.io'},
            {label: msg('Statistics'), link: 'https://stats.jenkins.io'},
         ]},
         {title: msg('Community'), links: [
            {label: msg('Forum'), link: 'https://community.jenkins.io'},
            {label: msg('Events'), link: '/events/'},
            {label: msg('Mailing lists'), link: '/mailing-lists/'},
            {label: msg('Chats'), link: '/chat/'},
            {label: msg('Special Interest Groups'), link: '/sigs/'},
            {label: msg('𝕏 (formerly Twitter)'), link: 'https://twitter.com/jenkinsci'},
            {label: msg('LinkedIn'), link: 'https://www.linkedin.com/company/jenkins-project/'},
            {label: msg('Bluesky'), link: 'https://bsky.app/profile/jenkinsci.bsky.social'},
            {label: msg('Mastodon'), link: 'https://mastodon.social/@Jenkinsci'},
            {label: msg('Youtube'), link: 'https://www.youtube.com/@jenkinscicd'},
            {label: msg('Reddit'), link: 'https://reddit.com/r/jenkinsci'},
         ]},
         {title: msg('Other'), links: [
            {label: msg('Code of Conduct'), link: '/project/conduct/'},
            {label: msg('Press information'), link: '/press/'},
            {label: msg('Merchandise'), link: '/merchandise/'},
            {label: msg('Artwork'), link: '/artwork/'},
            {label: msg('Awards'), link: '/awards/'},
         ]},
      ];

      return html`
<footer>
   <div class="inner">
      <nav class="links" aria-label=${msg('Footer')}>
         ${columns.map(column => html`
            <div class="column">
               <h2>${column.title}</h2>
               <ul>
                  ${column.links.map(item => html`<li><a href=${link(item.link)}>${item.label}</a></li>`)}
               </ul>
            </div>
         `)}
      </nav>
      <div class="bottom">
         <div class="meta">
            <div class="actions">
               ${!this.skipReportIssue
                  ? html`<jio-report-infra-issue sourcePath=${this.sourcePath} githubRepo=${this.githubRepo} .githubBranch=${ifDefined(this.githubBranch)}></jio-report-infra-issue>`
                  : nothing}
               <jio-improve-this-page sourcePath=${this.sourcePath} githubRepo=${this.githubRepo} .githubBranch=${ifDefined(this.githubBranch)}></jio-improve-this-page>
               <jio-report-a-problem sourcePath=${this.sourcePath} githubRepo=${this.githubRepo} .githubBranch=${ifDefined(this.githubBranch)} .template=${ifDefined(this.reportAProblemTemplate)}></jio-report-a-problem>
            </div>
            <p>${licenseHtmls[this.license] || nothing}</p>
         </div>
         <p class="legal">
            Copyright © ${new Date().getFullYear()} CD Foundation The Linux Foundation®. All rights reserved.
            The Linux Foundation has registered trademarks and uses trademarks. For a list of trademarks of The Linux Foundation, please see our
            <a href="https://www.linuxfoundation.org/legal/trademark-usage" target="_blank">Trademark Usage</a> page.
            Linux is a registered trademark of Linus Torvalds.
            <a href="https://www.linuxfoundation.org/legal/privacy-policy" target="_blank">Privacy Policy</a> and
            <a href="https://www.linuxfoundation.org/legal/terms" target="_blank">Terms of Use</a>.
         </p>
      </div>
   </div>
</footer>
    `;
   }
}

declare global {
   interface HTMLElementTagNameMap {
      'jio-footer': Footer;
   }
}
