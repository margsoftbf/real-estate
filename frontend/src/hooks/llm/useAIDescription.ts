import { useMutation } from '@tanstack/react-query';
import { useToast } from '@/contexts/ToastContext';
import {
  GenerateDescriptionRequest,
  GenerateDescriptionResponse,
  llmApi,
} from '@/lib/llm/api';
import type { ApiError } from '@/types/api';

export const useAIDescription = () => {
  const { showError } = useToast();

  return useMutation<
    GenerateDescriptionResponse,
    ApiError,
    GenerateDescriptionRequest
  >({
    mutationFn: (data) => llmApi.generateDescription(data),
    onError: (error) => showError(error.message),
  });
};
