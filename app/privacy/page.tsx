import type { Metadata } from "next";
import LegalPage, { A, H2, LI, P, Strong, UL } from "@/components/LegalPage";
import { COMPANY, PREVIOUS_COMPANY } from "@/lib/company";

export const metadata: Metadata = {
  title: "Privacy Policy — TrimTrack",
  description:
    "What TrimTrack collects, why, who else sees it, and how to get it deleted.",
  alternates: {
    canonical: "https://www.trimtrack.fit/privacy",
  },
};

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy Policy" updated="2 January 2027" current="/privacy">
      <P>
        TrimTrack is operated by <Strong>{COMPANY.name}</Strong>, a company
        registered in {COMPANY.registeredIn}, company number{" "}
        <Strong>{COMPANY.number}</Strong>
        {COMPANY.address && <>, at <Strong>{COMPANY.address}</Strong></>}. It is
        responsible for your information.
      </P>
      <P>
        Until January 2027, TrimTrack was operated by {PREVIOUS_COMPANY}. Your
        account and food diary moved to {COMPANY.name} with the app. What we
        collect and what we use it for has not changed.
      </P>

      <H2>What we collect</H2>
      <P>
        <Strong>Account</Strong> — your email address and a password. Passwords
        are stored hashed; we never see them. You can also choose a username,
        which other TrimTrack users see instead of your name.
      </P>
      <P>
        <Strong>What you log</Strong> — meals, calories and macros, your weight
        and weight history, your height, your goals, and the dates and times you
        logged them.
      </P>
      <P>
        <Strong>Photos of meals</Strong> — only when you use the scan feature.
        The photo is sent to Anthropic to identify the food. If Anthropic cannot
        process it, it is sent to OpenAI instead. We do not keep your meal
        photos. These providers may hold them for up to 30 days, or longer if
        they must for safety or legal reasons. They do not use them to train
        their models.
      </P>
      <P>
        <Strong>What you post</Strong> — anything you write in Circle, including
        your weight numbers if you choose to share them. Posts are visible to
        other TrimTrack users.
      </P>
      <P>
        <Strong>Coach conversations</Strong> — the messages you send the AI
        coach, so it can answer with your actual diary in view.
      </P>
      <P>
        <Strong>Basic technical data</Strong> — device type, app version, and
        error reports, so we can fix crashes.
      </P>
      <P>
        We do <Strong>not</Strong> collect your location, your contacts, or
        advertising identifiers, and we use no third-party advertising or
        analytics trackers.
      </P>

      <H2>Why we collect it</H2>
      <P>
        To run the app: show your daily totals, track progress over time, let the
        coach give relevant advice, and let the community work. Nothing else.
      </P>

      <H2>Our legal basis</H2>
      <UL>
        <LI>
          <Strong>Running your account and food diary</Strong> — we need this
          information to provide the service you signed up for (UK GDPR Article
          6(1)(b), contract).
        </LI>
        <LI>
          <Strong>Your health information</Strong> — your weight, height, goals,
          meals, meal photos and coach messages. We use these only with your
          explicit consent (Article 9(2)(a)), which we ask for when you sign up.
        </LI>
        <LI>
          <Strong>Keeping TrimTrack secure</Strong> — for example, limiting
          repeated login attempts. This is in our legitimate interests, and
          yours (Article 6(1)(f)).
        </LI>
      </UL>
      <P>
        You can withdraw your consent at any time by deleting your account in{" "}
        <Strong>Profile</Strong>, or by emailing{" "}
        <A href="mailto:privacy@trimtrack.fit">privacy@trimtrack.fit</A>. We
        cannot keep a food diary without this information, so withdrawing means
        closing your account. It does not affect anything we did before you
        withdrew.
      </P>

      <H2>Who else sees it</H2>
      <UL>
        <LI>
          <Strong>Supabase</Strong> — hosts our database; stores your account and
          your logs.
        </LI>
        <LI>
          <Strong>Vercel</Strong> — hosts the app.
        </LI>
        <LI>
          <Strong>Anthropic</Strong> — processes meal photos and coach messages.
          For the coach, this includes your name, today&apos;s meals, your
          weight and your goals. They do not train on this data.
        </LI>
        <LI>
          <Strong>OpenAI</Strong> — processes a meal photo only when Anthropic
          cannot. They do not train on this data.
        </LI>
        <LI>
          <Strong>Open Food Facts</Strong> and{" "}
          <Strong>USDA FoodData Central</Strong> — public food databases. They
          receive the food names or barcodes we look up, not your account
          details. Some searches go straight from your device to Open Food
          Facts, so they can see your IP address.
        </LI>
        <LI>
          <Strong>Resend</Strong> — sends confirmation and reminder emails.
        </LI>
        <LI>
          <Strong>Stripe</Strong> — payments are switched off.
          We do not take cards.
        </LI>
      </UL>
      <P>
        We do not sell your data. We do not share it with advertisers. We will
        only hand it to authorities where the law compels us to.
      </P>

      <H2>Where your data goes</H2>
      <P>
        {COMPANY.name}, which runs TrimTrack, is registered in{" "}
        {COMPANY.registeredIn}. Our database is hosted in Switzerland. The companies that host the app,
        send our emails and provide the AI are based in the United States, so
        some of your information is handled there. When your information leaves
        the UK, we rely on safeguards recognised by UK law. Email us if you would
        like the details.
      </P>

      <H2>Health data</H2>
      <P>
        TrimTrack is a food and weight diary. It is <Strong>not</Strong> a
        medical device and gives no medical advice. The AI coach cannot diagnose,
        treat, or prescribe. Talk to a doctor before making significant changes
        to how you eat, particularly if you are pregnant, diabetic, or being
        treated for an eating disorder.
      </P>

      <H2>How long we keep it</H2>
      <P>
        Until you delete it. Individual entries can be deleted any time in the
        app. Delete your whole account from{" "}
        <Strong>Profile → Delete account</Strong> (<Strong>You</Strong> in the
        phone app) — that permanently removes your
        meals, weight history, goals, posts and coach messages. We cannot recover
        them afterwards.
      </P>

      <H2>Your rights</H2>
      <P>
        Under UK GDPR you can ask for a copy of your data, ask us to correct it,
        ask us to
        erase it, ask us to limit how we use it, object to how we use it, or ask
        for it in a format you can move elsewhere. Email{" "}
        <A href="mailto:privacy@trimtrack.fit">privacy@trimtrack.fit</A> and we
        will respond within 30 days. You can also complain to the Information
        Commissioner&apos;s Office at <A href="https://ico.org.uk">ico.org.uk</A>
        .
      </P>

      <H2>Children</H2>
      <P>
        TrimTrack is not for under-16s. We do not knowingly collect data from
        children. If you believe a child has an account, email us and we will
        remove it.
      </P>

      <H2>Changes</H2>
      <P>
        If we change this policy we will update the date above and tell you in
        the app before the change takes effect.
      </P>

      <H2>Contact</H2>
      <P>
        {COMPANY.name}
        {COMPANY.address && <><br />{COMPANY.address}</>}
        <br />
        <A href="mailto:privacy@trimtrack.fit">privacy@trimtrack.fit</A>
      </P>
    </LegalPage>
  );
}
