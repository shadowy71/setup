'use client';
import { useState, useTransition } from 'react';
import { Button, Notice } from '@/components/ui';
import { beginEventPayment, verifyEventPayment } from '@/lib/actions/event-payments';

function loadCheckout() {
  if(window.Razorpay) return Promise.resolve();
  return new Promise((resolve,reject)=>{
    const script=document.createElement('script');script.src='https://checkout.razorpay.com/v1/checkout.js';script.async=true;
    script.onload=()=>resolve();script.onerror=()=>reject(new Error('Checkout unavailable'));document.head.appendChild(script);
  });
}
export function TicketPayment({eventId,ticketId,eventTitle}) {
  const [message,setMessage]=useState('');const [tone,setTone]=useState('neutral');const [pending,startTransition]=useTransition();
  function start() {
    setMessage('');startTransition(async()=>{
      const result=await beginEventPayment(eventId,ticketId);
      if(!result.ok){setTone('warning');setMessage(result.error);return;}
      try {
        await loadCheckout();
        const checkout=new window.Razorpay({key:result.keyId,amount:result.amount,currency:'INR',order_id:result.orderId,name:'Campus+',description:eventTitle,
          handler:async response=>{
            setTone('neutral');setMessage('Verifying payment with the server…');
            const verified=await verifyEventPayment(eventId,ticketId,response.razorpay_payment_id,response.razorpay_signature);
            if(!verified.ok){setTone('warning');setMessage(verified.error);return;}
            if(verified.outcome==='confirmed'){setTone('success');setMessage('Payment verified. Your registration is confirmed.');window.location.reload();}
            else if(verified.outcome==='refund_required'){setTone('warning');setMessage('Payment requires reconciliation. Do not pay again; contact the event organizer.');}
            else {setTone('neutral');setMessage('Payment is not captured yet. Check your registration again later.');}
          },modal:{ondismiss:()=>{setTone('neutral');setMessage('Checkout closed. Your reservation remains pending until it expires.');}},
        });
        checkout.on('payment.failed',()=>{setTone('warning');setMessage('Payment failed. You may retry while the reservation is active.');});
        checkout.open();
      } catch {setTone('warning');setMessage('Checkout could not be opened. Please try again.');}
    });
  }
  return <div className="flex flex-col gap-2"><Button type="button" disabled={pending} onClick={start}>{pending?'Preparing test checkout…':'Pay with Razorpay (test mode)'}</Button>{message?<Notice tone={tone}>{message}</Notice>:null}</div>;
}
