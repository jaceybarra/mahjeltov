import { ContentForm } from "@/components/admin/ContentForm";
import { AdminTitle } from "@/components/admin/ui";
import { editableFields } from "@/content/site";
import { getSiteContent } from "@/lib/content";

export const metadata = { title: "Site words" };

export default async function ContentAdmin() {
  const content = await getSiteContent();
  return (
    <>
      <AdminTitle title="Site words" intro="Change the welcome text, your story, contact details and social links. Blank fields are simply hidden on the website." />
      <div className="max-w-3xl"><ContentForm fields={editableFields} values={content} /></div>
    </>
  );
}
