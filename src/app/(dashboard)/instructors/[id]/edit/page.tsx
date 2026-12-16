import { InstructorForm } from "@/components/instructor/InstructorForm";

export default function EditInstructorPage({ params }: { params: { id: string } }) {
  return <InstructorForm id={params.id} />;
}
