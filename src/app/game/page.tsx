'use client'
import {useEffect} from 'react'
import {useRouter} from 'next/navigation'

export default function DeprecatedGamePage() {
    const router = useRouter();
    useEffect(() => {
        router.replace('/');
    }, [router]);
  return (
    <div className="flex h-screen w-full items-center justify-center bg-background">
      <p>Redirecting...</p>
    </div>
  );
}
