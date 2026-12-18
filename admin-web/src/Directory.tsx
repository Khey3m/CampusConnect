import { useState,useEffect } from "react";
import { request } from "./Review.tsx";

type Place = {
  id: string;
  name: string;
  kind: string;
  code: string;
  isPublished: boolean;
  parent: string;
};
export function Directory({ token }: { token: string }) {
  const [data, setData] = useState<Place[]>([]);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  async function sync(body?: object) {
    setBusy(true);
    try {
      if (body) await request("admin/place", token, body);
      const { places } = await request("admin/places", token);
      setData(places);
      setNotice(body ? "Place saved." : "Synthetic data only.");
    } catch {
      setNotice(
        "Unable to save or load. Check the name, parent and published children.",
      );
    } finally {
      setBusy(false);
    }
  }
  useEffect(()=>{void sync()},[token])
  return (
    <section className="space-y-4">
      <h2 className="text-xl font-semibold">Directory</h2>
      <button disabled={busy} onClick={() => sync()}>
        Refresh places
      </button>
      <p role="status">{notice}</p>
      {data.map((p) => (
        <form
          key={p.id + p.name}
          className="space-y-3 border-t pt-4"
          onSubmit={(e) => {
            e.preventDefault();
            const name = new FormData(e.currentTarget).get("name");
            const isPublished =
              ((e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement)
                .value === "publish";
            sync({ id: p.id, name, isPublished });
          }}
        >
          <label>
            {p.kind} • {p.code} • {p.isPublished ? "Published" : "Draft"}
            {p.parent && " • " + data.find((d) => d.id === p.parent)?.name}
            <input name="name" required maxLength={70} defaultValue={p.name} />
          </label>
          <div className="flex gap-3">
            <button disabled={busy} value="draft">
              Save draft
            </button>
            <button disabled={busy} value="publish">
              Publish
            </button>
          </div>
        </form>
      ))}
    </section>
  );
}
