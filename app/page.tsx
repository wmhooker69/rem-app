import Link from "next/link";
import styles from "./home.module.css";

const steps = [
  {
    title: "Tell Marion what you want",
    text: "Create a free account and describe your next home: where, how big, how many bedrooms and baths, your budget, land size and when you plan to buy.",
  },
  {
    title: "Get 5 homes a day",
    text: "Every morning you'll get up to 5 new homes that match, by email and on your dashboard. No endless scrolling.",
  },
  {
    title: "Keep the ones you love",
    text: "Favorite the keepers, remove the rest, and request a showing with one tap. Marion follows up personally.",
  },
];

export default function Home() {
  return (
    <>
      <section className={styles.hero}>
        <div className="container">
          <p className={styles.eyebrow}>Real Estate by Marion</p>
          <h1 className={styles.title}>
            Your next home, delivered five at a time.
          </h1>
          <p className={styles.lead}>
            Tell Marion what you&apos;re looking for once. Each day you&apos;ll
            get a short list of homes that fit, and you can pause anytime.
          </p>
          <div className={styles.actions}>
            <Link href="/signup" className="btn">
              Create a free account
            </Link>
            <Link href="/login" className="btn btn-outline">
              I already have one
            </Link>
          </div>
        </div>
      </section>

      <section className="container" aria-labelledby="how">
        <h2 id="how">How it works</h2>
        <ol className={styles.steps}>
          {steps.map((step, i) => (
            <li key={step.title} className="card">
              <span className={styles.num}>{i + 1}</span>
              <h3>{step.title}</h3>
              <p className="muted">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
