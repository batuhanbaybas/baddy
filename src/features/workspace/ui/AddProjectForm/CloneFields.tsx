import { repoNameFromUrl } from "@/features/workspace/lib/clone";
import { FolderPickerField, TextInputField } from "@/shared/ui";

export type CloneFieldsProps = {
  url: string;
  onUrlChange: (url: string, suggestedName: string | null) => void;
  destination: string | null;
  onChooseDestination: () => void;
  isChoosing: boolean;
  isCloning: boolean;
  urlError: string | null;
  destinationError: string | null;
};

/** The two things a clone needs: where the repository is, and the folder it is saved in. */
export function CloneFields({
  url,
  onUrlChange,
  destination,
  onChooseDestination,
  isChoosing,
  isCloning,
  urlError,
  destinationError,
}: CloneFieldsProps) {
  return (
    <>
      <TextInputField
        label="Repository address"
        placeholder="https://github.com/you/app.git"
        description="From GitHub or any git host. Private repositories work if git on this computer is already signed in."
        value={url}
        onChange={(value) => {
          onUrlChange(value, repoNameFromUrl(value));
        }}
        errorMessage={urlError}
        autoFocus
        isRequired
      />
      <FolderPickerField
        label="Save in"
        path={destination}
        onChoose={onChooseDestination}
        isPending={isChoosing}
        description={destination ? "The repository gets its own folder inside this one." : null}
        errorMessage={destinationError}
      />
      {isCloning && (
        <p role="status" className="text-sm text-muted-foreground">
          Cloning… this can take a while for a large repository.
        </p>
      )}
    </>
  );
}
