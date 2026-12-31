import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useRouter } from 'next/router';
import { useToast } from '@/contexts/ToastContext';
import { useAddProperty } from './useAddProperty';
import { propertiesLandlordApi } from '@/lib/properties/for-landlord/api';
import { propertyQueryKeys } from '@/lib/properties/query-keys';
import { PropertyType } from '@/types/properties/public-types';
vi.mock('next/router', () => ({
  useRouter: vi.fn(),
}));
vi.mock('@/contexts/ToastContext');
vi.mock('@/lib/properties/for-landlord/api');

const mockRouter = {
  push: vi.fn(),
};
const mockToast = {
  showSuccess: vi.fn(),
  showError: vi.fn(),
};
const createWrapper = (
  queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })
) => {
  const TestWrapper = ({ children }: { children: React.ReactNode }) =>
    React.createElement(QueryClientProvider, { client: queryClient }, children);

  TestWrapper.displayName = 'TestWrapper';
  return TestWrapper;
};

describe('useAddProperty', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useRouter, { partial: true }).mockReturnValue(mockRouter);
    vi.mocked(useToast, { partial: true }).mockReturnValue(mockToast);
  });

  it('should initialize with default form data', () => {
    const { result } = renderHook(() => useAddProperty(), {
      wrapper: createWrapper(),
    });

    expect(result.current.formData.type).toBe(PropertyType.RENT);
    expect(result.current.formData.price).toBe(0);
    expect(result.current.formData.city).toBe('');
    expect(result.current.formData.photos).toEqual(['']);
    expect(result.current.validationErrors).toEqual({});
    expect(result.current.isSubmitting).toBe(false);
  });

  it('should handle input changes correctly', () => {
    const { result } = renderHook(() => useAddProperty(), {
      wrapper: createWrapper(),
    });

    act(() => {
      result.current.handleChange('title', 'Test Property');
    });

    expect(result.current.formData.title).toBe('Test Property');
  });

  it('should handle city selection with coordinates', () => {
    const { result } = renderHook(() => useAddProperty(), {
      wrapper: createWrapper(),
    });
    const coordinates = { lat: 40.7128, lng: -74.006 };

    act(() => {
      result.current.handleCity('New York', coordinates);
    });

    expect(result.current.formData.city).toBe('New York');
    expect(result.current.formData.latitude).toBe(40.7128);
    expect(result.current.formData.longitude).toBe(-74.006);
  });

  it('should handle feature changes correctly', () => {
    const { result } = renderHook(() => useAddProperty(), {
      wrapper: createWrapper(),
    });

    act(() => {
      result.current.handleFeature('bedrooms', 2);
    });

    expect(result.current.formData.features?.bedrooms).toBe(2);
  });

  it('should add photo fields correctly', () => {
    const { result } = renderHook(() => useAddProperty(), {
      wrapper: createWrapper(),
    });

    act(() => {
      result.current.addPhoto();
    });

    expect(result.current.formData.photos).toEqual(['', '']);
  });

  it('should remove photo fields correctly', () => {
    const { result } = renderHook(() => useAddProperty(), {
      wrapper: createWrapper(),
    });
    act(() => {
      result.current.addPhoto();
    });
    act(() => {
      result.current.removePhoto(1);
    });

    expect(result.current.formData.photos).toEqual(['']);
  });

  it('should handle AI generated data correctly', () => {
    const { result } = renderHook(() => useAddProperty(), {
      wrapper: createWrapper(),
    });
    const aiData = {
      title: 'AI Generated Title',
      description: 'AI Generated Description',
      price: 1500,
    };

    act(() => {
      result.current.handleAI(aiData);
    });

    expect(result.current.formData.title).toBe('AI Generated Title');
    expect(result.current.formData.description).toBe(
      'AI Generated Description'
    );
    expect(result.current.formData.price).toBe(1500);
    expect(mockToast.showSuccess).toHaveBeenCalledWith(
      'AI description applied!'
    );
  });

  it('keeps the chosen city and its coordinates after AI generation', () => {
    const { result } = renderHook(() => useAddProperty(), {
      wrapper: createWrapper(),
    });

    act(() => result.current.handleCity('Krakow', { lat: 50.06, lng: 19.94 }));
    act(() => result.current.handleAI({ title: 'AI Generated Title' }));

    expect(result.current.formData).toMatchObject({
      title: 'AI Generated Title',
      city: 'Krakow',
      latitude: 50.06,
      longitude: 19.94,
    });
  });

  it('should handle form submission successfully', async () => {
    const queryClient = new QueryClient();
    const publicList = propertyQueryKeys.byType('rent', { page: 1 });
    queryClient.setQueryData(publicList, []);
    const { result } = renderHook(() => useAddProperty(), {
      wrapper: createWrapper(queryClient),
    });
    act(() => {
      result.current.handleChange('title', 'Test Property Title');
      result.current.handleChange('price', 1000);
      result.current.handleCity('Test City');
      result.current.handleChange('country', 'Test Country');
    });
    vi.mocked(propertiesLandlordApi.create, {
      partial: true,
    }).mockResolvedValueOnce({});

    const mockEvent = { preventDefault: vi.fn() } as unknown as React.FormEvent;

    await act(async () => {
      await result.current.handleSubmit(mockEvent);
    });

    expect(propertiesLandlordApi.create).toHaveBeenCalled();
    expect(mockToast.showSuccess).toHaveBeenCalledWith(
      'Listing created successfully!'
    );
    expect(mockRouter.push).toHaveBeenCalledWith('/landlord/my-listings');
    expect(queryClient.getQueryState(publicList)?.isInvalidated).toBe(true);
  });

  it('should handle form submission with validation errors', async () => {
    const { result } = renderHook(() => useAddProperty(), {
      wrapper: createWrapper(),
    });

    const mockEvent = { preventDefault: vi.fn() } as unknown as React.FormEvent;

    await act(async () => {
      await result.current.handleSubmit(mockEvent);
    });

    expect(Object.keys(result.current.validationErrors).length).toBeGreaterThan(
      0
    );
    expect(mockToast.showError).toHaveBeenCalledWith(
      'Please fix the validation errors before submitting'
    );
  });
});
