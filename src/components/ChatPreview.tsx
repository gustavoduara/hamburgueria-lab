// A mensagem como ela aparece no WhatsApp, com o *negrito* já aplicado.
export default function ChatPreview({ message }: { message: string }) {
  return (
    <div className="chat">
      <p>
        {message.split(/\*([^*\n]+)\*/).map((piece, index) => (index % 2 ? <strong key={index}>{piece}</strong> : piece))}
      </p>
    </div>
  )
}
