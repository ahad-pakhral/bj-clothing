
'use client';

import { useEffect } from 'react';
import { CheckCircle } from 'lucide-react';

export function LoadNotification() {
  useEffect(() => {
    // This function will handle showing the notification
    const showNotification = () => {
      new Notification('Task Completed', {
        body: "The page has successfully loaded.",
        icon: '/favicon.ico' // You can replace this with a better icon URL if you have one
      });
    };

    const requestAndShowNotification = () => {
       // Check if the browser supports notifications
      if (!('Notification' in window)) {
        console.log("This browser does not support desktop notification");
        return;
      }

      // Check the current permission status
      if (Notification.permission === 'granted') {
        // If it's granted, show the notification
        showNotification();
      } else if (Notification.permission !== 'denied') {
        // If permission is not denied, it's 'default'. Ask for permission.
        Notification.requestPermission().then(permission => {
          if (permission === 'granted') {
            showNotification();
          }
        });
      }
      // If permission is 'denied', we can't do anything.
    };

    // A small delay to ensure the page is fully settled before showing the notification
    const timer = setTimeout(requestAndShowNotification, 500);

    return () => clearTimeout(timer);
  }, []); // Run only once on mount

  return null; // This component doesn't render anything
}
