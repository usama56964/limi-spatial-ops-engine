
//src/pages/modules/EditModulePage.jsx
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { getModuleById } from "../../api/modules.api";
import ModuleForm from "../../components/modules/ModuleForm";
import LoadingState from "../../components/common/LoadingState";
import ErrorState from "../../components/common/ErrorState";

function normalizeModule(response) {
  if (response?.module) return response.module;
  if (response?.data && !Array.isArray(response.data)) return response.data;
  return response;
}

export default function EditModulePage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [moduleData, setModuleData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let isMounted = true;

    async function loadModule() {
      try {
        setIsLoading(true);
        setErrorMessage("");

        const response = await getModuleById(id);

        if (!isMounted) return;
        setModuleData(normalizeModule(response));
      } catch (error) {
        if (!isMounted) return;
        setErrorMessage(
          error?.data?.message || error?.message || "Failed to load module."
        );
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    loadModule();

    return () => {
      isMounted = false;
    };
  }, [id]);

  if (isLoading) {
    return <LoadingState message="Loading module..." />;
  }

  if (errorMessage) {
    return <ErrorState message={errorMessage} />;
  }

  return (
    <div className="edit-module-page">
      <div className="page-header">
        <div>
          <h1>Edit Module</h1>
          <p>Update module details.</p>
        </div>
      </div>

      <ModuleForm
        key={moduleData?.id || id}
        moduleData={moduleData}
        submitLabel="Save Changes"
        onCancel={() => navigate(`/modules/${id}`)}
        onSuccess={() => navigate(`/modules/${id}`)}
      />
    </div>
  );
}