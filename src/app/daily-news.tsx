import { news } from "@/lib/news";
export async function DailyNews() {
  const items = await news();
  if (!items.length) return null;
  return (
    <section className="news" aria-labelledby="news">
      <h2 id="news">Daily news</h2>
      <p>
        Curated external news. Articles are separate from verified policy
        documents.
      </p>
      <ul>
        {items.map((a) => (
          <li key={a.href}>
            <div>
              <small>
                {a.outlet} · Published{" "}
                <time dateTime={a.published}>
                  {new Intl.DateTimeFormat("en-GB", {
                    dateStyle: "medium",
                    timeStyle: "short",
                    timeZone: "UTC",
                  }).format(new Date(a.published))}{" "}
                  UTC
                </time>
              </small>
              <a href={a.href} rel="noreferrer">
                {a.headline}
              </a>
              {a.excerpt && <p>{a.excerpt}</p>}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
