
//src/pages/modules/CreateModulePage.jsx
import { useNavigate } from "react-router-dom";
import ModuleForm from "../../components/modules/ModuleForm";

export default function CreateModulePage() {
  const navigate = useNavigate();

  return (
    <div className="create-module-page">
      <div className="page-header">
        <div>
          <h1>Create Module</h1>
          <p>Add a new module to the system.</p>
        </div>
      </div>

      <ModuleForm
        key="create-module-form"
        onCancel={() => navigate("/modules")}
        onSuccess={(response) => {
          const moduleId =
            response?.module?.id || response?.data?.id || response?.id;

          if (moduleId) {
            navigate(`/modules/${moduleId}`);
          } else {
            navigate("/modules");
          }
        }}
      />
    </div>
  );
}