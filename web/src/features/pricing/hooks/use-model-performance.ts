/*
Copyright (C) 2023-2026 QuantumNous

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU Affero General Public License as
published by the Free Software Foundation, either version 3 of the
License, or (at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
GNU Affero General Public License for more details.

You should have received a copy of the GNU Affero General Public License
along with this program. If not, see <https://www.gnu.org/licenses/>.

For commercial licensing, please contact support@quantumnous.com
*/
import { useQuery } from '@tanstack/react-query'

import { getPerfMetrics } from '@/features/performance-metrics/api'
import { requireServerSuccess } from '@/lib/server-error-message'

/** The last 24 hours of a model, in one group or in all of them together. */
export function useModelPerformance(modelName: string, group?: string) {
  return useQuery({
    queryKey: group
      ? ['perf-metrics', modelName, group]
      : ['perf-metrics', modelName],
    queryFn: async () =>
      requireServerSuccess(await getPerfMetrics(modelName, 24, group)),
    staleTime: 60 * 1000,
    // A list asks for many at once, and a dash stands in for what is missing.
    meta: { errorToast: false },
  })
}
