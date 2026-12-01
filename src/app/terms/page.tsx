import type { Metadata } from "next";
import LegalPage, { LegalSection } from "@/components/LegalPage";

export const metadata: Metadata = {
  title: "Terms of Service — Stream",
  description: "Terms that apply when using Stream listening rooms and YouTube integrations.",
};

export default function TermsPage() {
  return (
    <LegalPage
      label="Rules for using Stream"
      title="Terms of Service"
      intro="These Terms govern your access to Stream, including accounts, shared listening rooms, saved libraries, and optional YouTube integrations."
    >
      <LegalSection title="1. Acceptance and eligibility">
        <p>By accessing or using Stream, you agree to these Terms and our Privacy Policy. If you do not agree, do not use the service. You must be at least 13 years old, or the minimum legal age required in your country, to create an account.</p>
      </LegalSection>

      <LegalSection title="2. Accounts and guest access">
        <p>You are responsible for accurate account information, keeping your credentials secure, and activity performed through your account. Notify us if you believe your account is compromised.</p>
        <p>Invite recipients may listen as anonymous guests. Guest access has limited features and does not include a persistent library, favorites, YouTube import, or room creation.</p>
      </LegalSection>

      <LegalSection title="3. Rooms and acceptable use">
        <p>Hosts control room access and may assign DJ permissions or remove participants. You agree not to misuse rooms, interfere with playback or other users, attempt unauthorized access, overload the service, distribute malware, or use Stream for unlawful, abusive, or infringing activity.</p>
        <p>You are responsible for the links, names, and other material you add to Stream and must have the right to share them.</p>
      </LegalSection>

      <LegalSection title="4. YouTube and third-party services">
        <p>Stream uses YouTube APIs and embedded playback. Your use of YouTube features is also subject to the <a href="https://www.youtube.com/t/terms" className="font-semibold text-white underline underline-offset-4" target="_blank" rel="noreferrer">YouTube Terms of Service</a>, the <a href="https://policies.google.com/privacy" className="font-semibold text-white underline underline-offset-4" target="_blank" rel="noreferrer">Google Privacy Policy</a>, and applicable Google API policies.</p>
        <p>Connecting YouTube is optional and provides read-only access for importing liked videos and playlists. Third-party services may change, restrict, or discontinue functionality, and Stream is not responsible for their availability or content.</p>
      </LegalSection>

      <LegalSection title="5. Intellectual property">
        <p>Stream&apos;s original interface, branding, and software are protected by applicable intellectual-property laws. These Terms give you a limited, personal, non-exclusive, revocable right to use the service. They do not transfer ownership of Stream or third-party media.</p>
        <p>Video titles, thumbnails, recordings, trademarks, and other YouTube materials belong to their respective owners.</p>
      </LegalSection>

      <LegalSection title="6. Service changes and availability">
        <p>Stream may add, modify, suspend, or discontinue features at any time. We may limit access to protect users, comply with law, address security risks, or prevent abuse. We do not guarantee uninterrupted, error-free, or permanently available service.</p>
      </LegalSection>

      <LegalSection title="7. Termination">
        <p>You may stop using Stream at any time. We may suspend or terminate access when we reasonably believe these Terms have been violated, activity threatens the service or other users, or suspension is required by law or a service provider.</p>
      </LegalSection>

      <LegalSection title="8. Disclaimers">
        <p>Stream is provided “as is” and “as available.” To the extent permitted by law, we disclaim implied warranties including merchantability, fitness for a particular purpose, non-infringement, and warranties arising from course of dealing.</p>
      </LegalSection>

      <LegalSection title="9. Limitation of liability">
        <p>To the extent permitted by law, Stream and its operators will not be liable for indirect, incidental, special, consequential, or punitive damages, lost data, lost profits, service interruptions, or third-party conduct arising from your use of the service.</p>
        <p>Some jurisdictions do not allow certain exclusions or limitations, so parts of this section may not apply to you.</p>
      </LegalSection>

      <LegalSection title="10. Changes and contact">
        <p>We may update these Terms as the service evolves. Continued use after revised Terms become effective means you accept the revision. The date above identifies the current version.</p>
        <p>For questions about these Terms, contact Stream through the <a href="https://github.com/waseemakram-dev/music-stream/issues" className="font-semibold text-white underline underline-offset-4" target="_blank" rel="noreferrer">support repository</a>. Do not post private credentials or sensitive personal information in a public issue.</p>
      </LegalSection>
    </LegalPage>
  );
}
