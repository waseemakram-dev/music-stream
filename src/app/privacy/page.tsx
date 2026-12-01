import type { Metadata } from "next";
import LegalPage, { LegalSection } from "@/components/LegalPage";

export const metadata: Metadata = {
  title: "Privacy Policy — Stream",
  description: "How Stream collects, uses, and protects account, listening, room, and YouTube data.",
};

export default function PrivacyPage() {
  return (
    <LegalPage
      label="Your data, explained"
      title="Privacy Policy"
      intro="This policy explains what Stream collects, why we use it, and the choices you have when you create rooms, listen with friends, or connect your YouTube account."
    >
      <LegalSection title="1. Scope">
        <p>This Privacy Policy applies to the Stream website and listening-room service available at yasir-waseem.netlify.app. By using Stream, you acknowledge the practices described here.</p>
      </LegalSection>

      <LegalSection title="2. Information we collect">
        <p><strong className="text-white">Account information.</strong> When you register, we process your email address, display name, Firebase user ID, and authentication state. Guests receive an anonymous Firebase identifier and may provide a display name.</p>
        <p><strong className="text-white">Room activity.</strong> We store room names and codes, membership and role information, queue entries, shared playback state, and presence timestamps so participants can listen together.</p>
        <p><strong className="text-white">Your Stream library.</strong> For registered users, we store songs you favorite and tracks played through Stream, including YouTube video IDs, titles, channel names, and thumbnails.</p>
        <p><strong className="text-white">Technical information.</strong> Our hosting, authentication, database, and media providers may process device, network, cookie, diagnostic, and usage information needed to secure and operate their services.</p>
      </LegalSection>

      <LegalSection title="3. YouTube account data">
        <p>Connecting YouTube is optional. If you choose to connect, Stream requests the read-only scope <code className="rounded bg-white/10 px-1.5 py-1 text-sm text-white">https://www.googleapis.com/auth/youtube.readonly</code> to display your liked videos and playlists and let you choose what to import.</p>
        <p>The Google access token used for an import is kept temporarily in browser memory and is not stored in our database. When you import a source, Stream stores the selected video metadata in your Stream favorites. Stream does not receive your Google password and cannot edit your YouTube account.</p>
        <p>Stream&apos;s use and transfer of information received from Google APIs adheres to the <a href="https://developers.google.com/terms/api-services-user-data-policy" className="font-semibold text-white underline underline-offset-4" target="_blank" rel="noreferrer">Google API Services User Data Policy</a>, including its Limited Use requirements.</p>
      </LegalSection>

      <LegalSection title="4. How we use information">
        <ul className="list-disc space-y-2 pl-6">
          <li>Authenticate users and preserve account preferences.</li>
          <li>Create, join, secure, and synchronize listening rooms.</li>
          <li>Maintain favorites, recently played tracks, and imported YouTube selections.</li>
          <li>Operate, troubleshoot, protect, and improve Stream.</li>
          <li>Comply with legal obligations and enforce our Terms of Service.</li>
        </ul>
        <p>We do not sell your personal information or use Google user data for advertising.</p>
      </LegalSection>

      <LegalSection title="5. Services that process data">
        <p>Stream relies on Google Firebase for authentication and Firestore storage, Google and YouTube for account authorization, search, metadata and playback, and Netlify for hosting and delivery. These providers process information under their own terms and privacy policies.</p>
        <p>We disclose data only as needed to provide these features, protect Stream and its users, comply with law, or complete a business transfer subject to appropriate safeguards.</p>
      </LegalSection>

      <LegalSection title="6. Retention and security">
        <p>Account and library information is retained while needed to provide Stream or until it is deleted or deletion is requested. Room and presence information may remain in Firestore until the room data is removed. We use access controls and provider security features, but no online service can guarantee absolute security.</p>
      </LegalSection>

      <LegalSection title="7. Your choices">
        <ul className="list-disc space-y-2 pl-6">
          <li>You may use an invite as a guest without creating a permanent Stream account.</li>
          <li>You may choose whether to connect YouTube and which playlists to import.</li>
          <li>You may revoke Stream&apos;s Google access at <a href="https://myaccount.google.com/permissions" className="font-semibold text-white underline underline-offset-4" target="_blank" rel="noreferrer">Google Account permissions</a>.</li>
          <li>You may request access to or deletion of your Stream data using the contact method below.</li>
        </ul>
      </LegalSection>

      <LegalSection title="8. Children">
        <p>Stream is not directed to children under 13, or the minimum age required in their country to consent to online services. We do not knowingly collect personal information from children below that age.</p>
      </LegalSection>

      <LegalSection title="9. Changes and contact">
        <p>We may update this policy as Stream changes. The date above shows the latest revision. Material changes will be presented through the service where appropriate.</p>
        <p>For privacy questions or data requests, open a request through the <a href="https://github.com/waseemakram-dev/music-stream/issues" className="font-semibold text-white underline underline-offset-4" target="_blank" rel="noreferrer">Stream support repository</a>. Do not include passwords, access tokens, or other sensitive credentials in a public issue.</p>
      </LegalSection>
    </LegalPage>
  );
}
