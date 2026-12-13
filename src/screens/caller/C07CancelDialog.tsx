import { Button } from '../../components/Button';
import { Dialog } from '../../components/Dialog';
import { useT } from '../../i18n';

/** Reachable only from tracking. Keeping the request is the default. */
export default function C07CancelDialog({ onKeep, onConfirm }: { onKeep: () => void; onConfirm: () => void }) {
  const t = useT();
  return (
    <Dialog title={t('cancel.title')} body={t('cancel.body')} onDismiss={onKeep}>
      <Button autoFocus onClick={onKeep}>
        {t('cancel.keep')}
      </Button>
      <Button variant="dangerOutline" onClick={onConfirm}>
        {t('cancel.confirm')}
      </Button>
    </Dialog>
  );
}
