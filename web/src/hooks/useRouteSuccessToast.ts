import { useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'

export function useRouteSuccessToast() {
  const location = useLocation()
  const navigate = useNavigate()
  const success = (location.state as { success?: string } | null)?.success

  useEffect(() => {
    if (!success) return
    toast.success(success, { toastId: `route-success:${success}` })
    void navigate(`${location.pathname}${location.search}`, { replace: true, state: null })
  }, [location.pathname, location.search, navigate, success])
}
