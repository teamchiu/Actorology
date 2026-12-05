import { getApiErrorDetails } from '../../api/apiClient';
import { verifyActorContext } from '../../services/actorBootstrap';
import { submitDailyCheck } from '../../services/checkinSubmission';
import { readCheckinSlot } from '../records/recordsGateway';
import { getMorningServerDate } from '../../services/morningCheck';
import { useAuthStore } from '../../stores/useAuthStore';
import { useMorningDraftStore } from '../../stores/useMorningDraftStore';
import { useOfflineQueueStore } from '../../stores/useOfflineQueueStore';
import type { MorningDraft } from '../../utils/encryptedMorningDraft';
import type { MorningCheckSubmission } from '../../../shared/protocol/contracts';

export const defaultCheckinGateway = {
  getServerDate: getMorningServerDate,
  async verifyContext(user: Parameters<typeof verifyActorContext>[0], productionId: string, signal: AbortSignal, isCurrent: () => boolean) {
    const verified = await verifyActorContext(user, productionId, signal);
    if (isCurrent()) useAuthStore.setState({ offlineContext: verified.context, contextSource: 'ONLINE_SERVER_VERIFIED_NOW' });
  },
  getCheckinSlot: readCheckinSlot,
  submit: submitDailyCheck,
  enqueue(payload: MorningCheckSubmission, draft: MorningDraft) {
    return useOfflineQueueStore.getState().enqueue({ ...payload, partialDraftRevision: draft.revision,
      partialDraftInstanceId: draft.instanceId, serverSubmissionDay: draft.serverSubmissionDay });
  },
  async acknowledge(draft: MorningDraft, sourceRevision: string, isCurrent: () => boolean) {
    await useOfflineQueueStore.getState().acknowledgeReviewedMorning(draft.actorId, draft.productionId, sourceRevision, draft.instanceId);
    if (isCurrent()) await useMorningDraftStore.getState().acknowledge(draft.actorId, draft.productionId, draft.revision);
  },
  explainError(failure: unknown, lang: 'ko' | 'en' = 'ko') {
    const api = getApiErrorDetails(failure);
    if (lang === 'en') {
      if (api?.code === 'CLIENT_UPGRADE_REQUIRED') return 'Update the app before trying again. Your answers are retained.';
      if (api?.status === 429) return 'Please try again in a moment. Your answers are retained.';
      if (api?.status === 422 || api?.status === 409) return 'The production, date, or account could not be confirmed. Your answers are retained and submission is unconfirmed.';
      return 'Submission could not be verified. Your answers are retained. Please try again.';
    }
    if (api?.code === 'CLIENT_UPGRADE_REQUIRED') return '앱을 새로고침하거나 업데이트한 뒤 다시 시도해 주세요. 답변은 유지됩니다.';
    if (api?.status === 429) return '잠시 후 다시 시도해 주세요. 답변은 그대로 유지됩니다.';
    if (api?.status === 422 || api?.status === 409) return '계정·작품·촬영일을 확인하지 못했어요. 완료로 처리하지 않았고 답변은 유지됩니다.';
    return '연결을 확인한 뒤 다시 시도해 주세요. 제출 완료가 아니며 답변은 유지됩니다.';
  },
};
