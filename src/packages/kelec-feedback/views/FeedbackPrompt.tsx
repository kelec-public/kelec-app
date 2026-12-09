import { FeedbackForm } from "../models/FeedbackForm";
import { useFeedbackPrompt } from "../controllers/useFeedbackPrompt";
import FeedbackDialog from "./FeedbackDialog";

type Props = {
    readonly form: FeedbackForm;
}

/** À poser dans un écran : compte ses ouvertures et pose la question du formulaire au bon moment (voir `useFeedbackPrompt`). */
function FeedbackPrompt({ form }: Props): React.JSX.Element {
    const { visible, answer, close } = useFeedbackPrompt(form);
    return <FeedbackDialog form={form} visible={visible} onAnswer={answer} onClose={close} />;
}

export default FeedbackPrompt;
