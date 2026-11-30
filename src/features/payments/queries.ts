import { useMutation, useQuery } from '@tanstack/react-query'
import { createPayment, getPaymentStatus } from './api'

export function useCreatePayment() {
  return useMutation({ mutationFn: createPayment })
}

export function usePaymentStatus(orderId: string | null) {
  return useQuery({
    queryKey: ['payments', 'status', orderId],
    queryFn: () => getPaymentStatus(orderId as string),
    enabled: !!orderId,
    // polling hanya selama masih pending
    refetchInterval: (query) => (query.state.data?.status === 'pending' ? 5000 : false),
  })
}