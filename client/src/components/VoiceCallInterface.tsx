import { useState, useEffect } from "react";
import { Mic, MicOff, PhoneOff, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useWebRTC } from "@/hooks/useWebRTC";

interface VoiceCallInterfaceProps {
  contactId: string;
  contactName: string;
  onEndCall: () => void;
  isIncoming?: boolean;
  callOffer?: RTCSessionDescriptionInit;
}

export function VoiceCallInterface({
  contactId,
  contactName,
  onEndCall,
  isIncoming = false,
  callOffer,
}: VoiceCallInterfaceProps) {
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeaker, setIsSpeaker] = useState(false);
  const [callStatus, setCallStatus] = useState<"connecting" | "ringing" | "connected">(
    isIncoming ? "ringing" : "connecting"
  );
  const [callDuration, setCallDuration] = useState(0);

  const { startCall, answerCall, endCall, toggleMute } = useWebRTC({
    onCallEnded: onEndCall,
  });

  useEffect(() => {
    if (!isIncoming) {
      // Initiate outgoing call
      startCall(contactId)
        .then(() => {
          setCallStatus("connected");
        })
        .catch((error) => {
          console.error("Failed to start call:", error);
          onEndCall();
        });
    }
  }, [isIncoming, contactId, startCall, onEndCall]);

  useEffect(() => {
    if (callStatus === "connected") {
      const interval = setInterval(() => {
        setCallDuration((prev) => prev + 1);
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [callStatus]);

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  const handleAccept = () => {
    if (callOffer) {
      answerCall(contactId, callOffer)
        .then(() => {
          setCallStatus("connected");
        })
        .catch((error) => {
          console.error("Failed to answer call:", error);
          onEndCall();
        });
    }
  };

  const handleMuteToggle = () => {
    const muted = toggleMute();
    setIsMuted(muted);
  };

  const handleEndCall = () => {
    endCall();
    onEndCall();
  };

  return (
    <div className="fixed inset-0 z-50 bg-background flex flex-col items-center justify-between py-24 px-6">
      {/* Contact Info */}
      <div className="text-center">
        <Avatar className="w-32 h-32 mx-auto mb-6">
          <AvatarFallback className="bg-primary text-primary-foreground font-semibold text-4xl">
            {getInitials(contactName)}
          </AvatarFallback>
        </Avatar>
        <h2 className="text-2xl font-semibold mb-2" data-testid="text-call-contact-name">
          {contactName}
        </h2>
        <p className="text-base text-muted-foreground" data-testid="text-call-status">
          {callStatus === "connecting" && "Connecting..."}
          {callStatus === "ringing" && "Incoming call"}
          {callStatus === "connected" && formatDuration(callDuration)}
        </p>
      </div>

      {/* Call Controls */}
      {isIncoming && callStatus === "ringing" ? (
        <div className="flex items-center gap-8">
          <Button
            size="icon"
            variant="destructive"
            className="w-16 h-16 rounded-full"
            onClick={handleEndCall}
            data-testid="button-reject-call"
          >
            <PhoneOff className="w-6 h-6" />
          </Button>
          <Button
            size="icon"
            className="w-20 h-20 rounded-full bg-status-online hover:bg-status-online/90"
            onClick={handleAccept}
            data-testid="button-accept-call"
          >
            <Phone className="w-8 h-8" />
          </Button>
        </div>
      ) : (
        <div className="flex items-center gap-8">
          <Button
            size="icon"
            variant={isMuted ? "default" : "secondary"}
            className="w-16 h-16 rounded-full"
            onClick={handleMuteToggle}
            data-testid="button-mute"
          >
            {isMuted ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
          </Button>
          <Button
            size="icon"
            variant="destructive"
            className="w-20 h-20 rounded-full"
            onClick={handleEndCall}
            data-testid="button-end-call"
          >
            <PhoneOff className="w-8 h-8" />
          </Button>
          <Button
            size="icon"
            variant={isSpeaker ? "default" : "secondary"}
            className="w-16 h-16 rounded-full"
            onClick={() => setIsSpeaker(!isSpeaker)}
            data-testid="button-speaker"
          >
            <Volume2 className="w-6 h-6" />
          </Button>
        </div>
      )}
    </div>
  );
}

function Phone({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
    </svg>
  );
}
