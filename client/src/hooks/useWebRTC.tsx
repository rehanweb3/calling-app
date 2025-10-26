import { useRef, useCallback, useEffect } from "react";
import { useWebSocket } from "@/components/WebSocketProvider";

interface UseWebRTCOptions {
  onCallEnded?: () => void;
  onIncomingCall?: (callerId: string) => void;
}

export function useWebRTC({ onCallEnded, onIncomingCall }: UseWebRTCOptions = {}) {
  const { sendMessage, on, off } = useWebSocket();
  const peerConnectionRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const remoteStreamRef = useRef<MediaStream | null>(null);

  const configuration: RTCConfiguration = {
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' },
    ],
  };

  useEffect(() => {
    // Handle incoming call offer
    on('call_offer', async (data: any) => {
      if (onIncomingCall) {
        onIncomingCall(data.callerId);
      }
    });

    // Handle call answer
    on('call_answer', async (data: any) => {
      if (peerConnectionRef.current && data.answer) {
        await peerConnectionRef.current.setRemoteDescription(
          new RTCSessionDescription(data.answer)
        );
      }
    });

    // Handle ICE candidates
    on('ice_candidate', async (data: any) => {
      if (peerConnectionRef.current && data.candidate) {
        await peerConnectionRef.current.addIceCandidate(
          new RTCIceCandidate(data.candidate)
        );
      }
    });

    // Handle call end
    on('call_end', () => {
      endCall();
    });

    return () => {
      off('call_offer');
      off('call_answer');
      off('ice_candidate');
      off('call_end');
    };
  }, [on, off, onIncomingCall]);

  const createPeerConnection = useCallback((targetId: string) => {
    const pc = new RTCPeerConnection(configuration);
    peerConnectionRef.current = pc;

    // Handle ICE candidates
    pc.onicecandidate = (event) => {
      if (event.candidate) {
        sendMessage({
          type: 'ice_candidate',
          targetId,
          candidate: event.candidate,
        });
      }
    };

    // Handle remote stream
    pc.ontrack = (event) => {
      remoteStreamRef.current = event.streams[0];
    };

    return pc;
  }, [sendMessage]);

  const startCall = useCallback(async (targetId: string) => {
    try {
      // Get local media stream
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: false,
      });
      localStreamRef.current = stream;

      // Create peer connection
      const pc = createPeerConnection(targetId);

      // Add local stream to peer connection
      stream.getTracks().forEach((track) => {
        pc.addTrack(track, stream);
      });

      // Create and send offer
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);

      sendMessage({
        type: 'call_offer',
        receiverId: targetId,
        offer,
      });

      return stream;
    } catch (error) {
      console.error('Error starting call:', error);
      throw error;
    }
  }, [createPeerConnection, sendMessage]);

  const answerCall = useCallback(async (callerId: string, offer: RTCSessionDescriptionInit) => {
    try {
      // Get local media stream
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: false,
      });
      localStreamRef.current = stream;

      // Create peer connection
      const pc = createPeerConnection(callerId);

      // Add local stream to peer connection
      stream.getTracks().forEach((track) => {
        pc.addTrack(track, stream);
      });

      // Set remote description (offer)
      await pc.setRemoteDescription(new RTCSessionDescription(offer));

      // Create and send answer
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);

      sendMessage({
        type: 'call_answer',
        callerId,
        answer,
      });

      return stream;
    } catch (error) {
      console.error('Error answering call:', error);
      throw error;
    }
  }, [createPeerConnection, sendMessage]);

  const endCall = useCallback(() => {
    // Close peer connection
    if (peerConnectionRef.current) {
      peerConnectionRef.current.close();
      peerConnectionRef.current = null;
    }

    // Stop local stream
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => track.stop());
      localStreamRef.current = null;
    }

    // Clear remote stream
    remoteStreamRef.current = null;

    if (onCallEnded) {
      onCallEnded();
    }
  }, [onCallEnded]);

  const toggleMute = useCallback(() => {
    if (localStreamRef.current) {
      const audioTrack = localStreamRef.current.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        return !audioTrack.enabled;
      }
    }
    return false;
  }, []);

  return {
    startCall,
    answerCall,
    endCall,
    toggleMute,
    localStream: localStreamRef.current,
    remoteStream: remoteStreamRef.current,
  };
}
